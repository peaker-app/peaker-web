import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { IntlWrapper } from "@/test/IntlWrapper";
import type { CursorPage, ModerationDecisionPayload, NotificationResponse } from "@/types/api";

const apiFetch = vi.fn();
const toastSuccess = vi.fn();

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  Link: ({ href, children, ...rest }: { href: unknown; children: ReactNode }) => (
    <a href={typeof href === "string" ? href : JSON.stringify(href)} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/api/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/client")>("@/lib/api/client");

  return { ...actual, apiFetch: (path: string, init?: RequestInit) => apiFetch(path, init) };
});

vi.mock("sonner", () => ({
  toast: { success: (message: string) => toastSuccess(message), error: vi.fn() },
}));

const { ReportButton } = await import("./ReportButton");
const { NoticeForm } = await import("./NoticeForm");
const { NotificationsPage } = await import("./NotificationsPage");
const { HiddenContentBanner } = await import("./HiddenContentBanner");
const { HiddenBadge } = await import("./HiddenBadge");

const Wrapper = ({ children }: { children: ReactNode }) => (
  <IntlWrapper>
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {children}
    </QueryClientProvider>
  </IntlWrapper>
);

const problem = (status: number, title?: string, errors?: Record<string, string[]>) =>
  new ApiError({ status, title, errors });

beforeEach(() => {
  apiFetch.mockResolvedValue({});
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("ReportDialog", () => {
  const openReport = async () => {
    render(<ReportButton target={{ type: "Photo", id: "p1", ascentId: "a1" }} label="Report photo" />, {
      wrapper: Wrapper,
    });
    await userEvent.click(screen.getByRole("button", { name: "Report photo" }));

    return screen.findByRole("dialog", { name: "Report this photo" });
  };

  it("reportDialog_withoutReason_asksForOneAndSendsNothing", async () => {
    const dialog = await openReport();

    await userEvent.click(within(dialog).getByRole("button", { name: "Send report" }));

    expect(within(dialog).getByText("Choose a reason.")).toBeInTheDocument();
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it("reportDialog_filed_sendsTheTargetThenClosesWithAToast", async () => {
    const dialog = await openReport();

    await userEvent.click(within(dialog).getByRole("radio", { name: "Spam or unwanted advertising" }));
    await userEvent.type(within(dialog).getByLabelText("Details (optional)"), "Shop ad");
    await userEvent.click(within(dialog).getByRole("button", { name: "Send report" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(apiFetch).toHaveBeenCalledWith("social/reports", {
      method: "POST",
      body: JSON.stringify({ targetType: "Photo", targetId: "p1", ascentId: "a1", reason: "Spam", details: "Shop ad" }),
    });
    expect(toastSuccess).toHaveBeenCalledWith("Report sent. Thanks for letting us know.");
  });

  it.each([
    [problem(409, "Report.AlreadyFiled"), "You'd already reported this content. We're reviewing it."],
    [problem(429, "Report.RateLimited"), "You've sent a lot of reports in a short time. Try again in a while."],
  ])("reportDialog_expectedRefusal_isShownInline", async (error, message) => {
    apiFetch.mockRejectedValue(error);
    const dialog = await openReport();

    await userEvent.click(within(dialog).getByRole("radio", { name: "Harassment or bullying" }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Send report" }));

    expect(await within(dialog).findByRole("status")).toHaveTextContent(message);
    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it("reportDialog_targetGone_showsTheTranslatedError", async () => {
    apiFetch.mockRejectedValue(problem(404, "Report.TargetNotFound"));
    const dialog = await openReport();

    await userEvent.click(within(dialog).getByRole("radio", { name: "Something else" }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Send report" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "That content no longer exists or you can no longer see it.",
    );
  });
});

describe("NoticeForm", () => {
  const fillNotice = async () => {
    await userEvent.type(screen.getByLabelText("Full name"), "Lucía Gil");
    await userEvent.type(screen.getByLabelText("Email"), "lucia@correo.es");
    await userEvent.type(screen.getByLabelText("Address of the content"), "https://peaker.es/en/ascents/a1");
    await userEvent.click(screen.getByRole("radio", { name: "Intellectual property infringement" }));
    await userEvent.type(screen.getByLabelText("Why you think it's illegal"), "The photo is mine.");
    await userEvent.click(screen.getByRole("checkbox"));
  };

  it("noticeForm_empty_marksEveryRequiredFieldWithoutSending", async () => {
    render(<NoticeForm />, { wrapper: Wrapper });

    await userEvent.click(screen.getByRole("button", { name: "Send notice" }));

    expect(await screen.findByText("To send the notice you need to tick this declaration.")).toBeInTheDocument();
    expect(screen.getByText("Choose a reason.")).toBeInTheDocument();
    expect(screen.getByLabelText("Full name")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Address of the content")).toHaveAttribute("aria-describedby", expect.stringContaining("error"));
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it("noticeForm_accepted_showsTheAcknowledgementWithTheReferenceAndFocusesIt", async () => {
    apiFetch.mockResolvedValue({ reference: "0193f2c4-aaaa-7bbb-8ccc-123456789abc" });
    render(<NoticeForm />, { wrapper: Wrapper });

    await fillNotice();
    await userEvent.click(screen.getByRole("button", { name: "Send notice" }));

    const status = await screen.findByRole("status");
    expect(status).toHaveTextContent("We've received your notice");
    expect(status).toHaveTextContent("0193f2c4-aaaa-7bbb-8ccc-123456789abc");
    expect(status).toHaveFocus();
    expect(apiFetch).toHaveBeenCalledWith("social/notices", {
      method: "POST",
      body: JSON.stringify({
        name: "Lucía Gil",
        email: "lucia@correo.es",
        contentUrl: "https://peaker.es/en/ascents/a1",
        reason: "IntellectualProperty",
        explanation: "The photo is mine.",
        goodFaith: true,
        locale: "en",
      }),
    });
  });

  it("noticeForm_serverRejectsAField_marksThatField", async () => {
    apiFetch.mockRejectedValue(problem(400, undefined, { contentUrl: ["Indica la dirección web del contenido."] }));
    render(<NoticeForm />, { wrapper: Wrapper });

    await fillNotice();
    await userEvent.click(screen.getByRole("button", { name: "Send notice" }));

    expect(await screen.findByText("Enter the full address, starting with https://.")).toBeInTheDocument();
    expect(screen.getByLabelText("Address of the content")).toHaveAttribute("aria-invalid", "true");
  });

  it("noticeForm_rateLimited_explainsItInline", async () => {
    apiFetch.mockRejectedValue(problem(429));
    render(<NoticeForm />, { wrapper: Wrapper });

    await fillNotice();
    await userEvent.click(screen.getByRole("button", { name: "Send notice" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Too many notices have been sent from this connection. Try again in an hour.",
    );
  });
});

const decision: ModerationDecisionPayload = {
  targetType: "Ascent",
  targetId: "a1",
  ascentId: null,
  action: "Hide",
  reason: "HateSpeech",
  statement: "Las notas de ruta incluyen insultos.",
  origin: "ExternalNotice",
  decidedAtUtc: "2026-12-23T10:00:00Z",
};

const page = (items: NotificationResponse[], nextCursor: string | null = null): CursorPage<NotificationResponse> => ({
  items,
  nextCursor,
});

const notification = (id: string, payload: ModerationDecisionPayload = decision): NotificationResponse => ({
  id,
  type: "ModerationDecision",
  actorId: null,
  subjectType: payload.targetType,
  subjectId: payload.targetId,
  payload,
  createdAtUtc: payload.decidedAtUtc,
  readAtUtc: null,
});

describe("NotificationsPage", () => {
  it("notificationsPage_decision_showsTheMeasureReasonStatementOriginAndHowToRespond", async () => {
    apiFetch.mockResolvedValue(page([notification("n1")]));
    render(<NotificationsPage contactEmail="hola@peaker.es" />, { wrapper: Wrapper });

    const card = await screen.findByRole("article");
    expect(within(card).getByRole("heading", { name: "We've hidden one of your ascents" })).toBeInTheDocument();
    expect(within(card).getByText("Hate speech")).toBeInTheDocument();
    expect(within(card).getByText("Las notas de ruta incluyen insultos.")).toBeInTheDocument();
    expect(within(card).getByText("A notice from a third party")).toBeInTheDocument();
    expect(within(card).getByRole("link", { name: "View the ascent" })).toHaveAttribute("href", "/dashboard/ascents/a1");
    expect(within(card).getByRole("link", { name: "hola@peaker.es" })).toHaveAttribute("href", "mailto:hola@peaker.es");
    expect(apiFetch).toHaveBeenCalledWith("social/notifications?size=20", undefined);
  });

  it("notificationsPage_hiddenComment_linksToTheThread", async () => {
    const hiddenComment: ModerationDecisionPayload = { ...decision, targetType: "Comment", targetId: "c1", ascentId: "a3" };
    apiFetch.mockResolvedValue(page([notification("n1", hiddenComment)]));
    render(<NotificationsPage contactEmail="hola@peaker.es" />, { wrapper: Wrapper });

    expect(await screen.findByRole("heading", { name: "We've hidden one of your comments" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View the comment" })).toHaveAttribute("href", "/ascents/a3#comments");
  });

  it("notificationsPage_nothingYet_showsTheEmptyState", async () => {
    apiFetch.mockResolvedValue(page([]));
    render(<NotificationsPage contactEmail="hola@peaker.es" />, { wrapper: Wrapper });

    expect(await screen.findByText("You have no notifications")).toBeInTheDocument();
  });

  it("notificationsPage_loadMore_appendsTheNextPageAndAnnouncesIt", async () => {
    const restored: ModerationDecisionPayload = { ...decision, action: "Restore", targetType: "Profile", targetId: "u1" };
    apiFetch
      .mockResolvedValueOnce(page([notification("n1")], "next"))
      .mockResolvedValueOnce(page([notification("n2", restored)]));
    render(<NotificationsPage contactEmail="hola@peaker.es" />, { wrapper: Wrapper });

    await userEvent.click(await screen.findByRole("button", { name: "Load more" }));

    expect(await screen.findByRole("heading", { name: "We've restored your profile" })).toBeInTheDocument();
    expect(screen.getByText("1 more notification")).toBeInTheDocument();
    expect(apiFetch).toHaveBeenLastCalledWith("social/notifications?size=20&cursor=next", undefined);
    await waitFor(() => expect(document.getElementById("notification-n2")).toHaveFocus());
  });

  it("notificationsPage_failure_offersToRetry", async () => {
    apiFetch.mockRejectedValue(problem(403));
    render(<NotificationsPage contactEmail="hola@peaker.es" />, { wrapper: Wrapper });

    expect(await screen.findByRole("button", { name: /Retry|Try again/ })).toBeInTheDocument();
  });
});

describe("hidden content markers", () => {
  it("hiddenContentBanner_ascent_explainsItAndLinksToTheReasons", () => {
    render(<HiddenContentBanner kind="ascent" />, { wrapper: IntlWrapper });

    expect(screen.getByRole("status")).toHaveTextContent("This ascent is hidden");
    expect(screen.getByRole("link", { name: "See the reasons" })).toHaveAttribute("href", "/dashboard/notifications");
  });

  it("hiddenBadge_saysItWasHiddenByModeration", () => {
    render(<HiddenBadge />, { wrapper: IntlWrapper });

    expect(screen.getByText("Hidden by moderation")).toBeInTheDocument();
  });
});
