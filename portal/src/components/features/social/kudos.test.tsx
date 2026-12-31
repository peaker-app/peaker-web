import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { IntlWrapper } from "@/test/IntlWrapper";
import type { KudosResponse, ProfileCardResponse } from "@/types/api";

const apiFetch = vi.fn();
const refresh = vi.fn();
const toastSuccess = vi.fn();
const toastError = vi.fn();

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }),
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
  toast: {
    success: (message: string) => toastSuccess(message),
    error: (message: string) => toastError(message),
  },
}));

const { KudosButton } = await import("./KudosButton");
const { BlockedProfileNotice } = await import("./BlockedProfileNotice");

const ana: ProfileCardResponse = { userId: "u2", displayName: "Ana Peña", slug: "ana", avatarUrl: null, visibility: "Public" };

const kudosPage = (items: KudosResponse["users"]["items"]): KudosResponse => ({
  count: items.length,
  hasKudoed: false,
  users: { items, page: 1, size: 20, totalCount: items.length, totalPages: 1 },
});

const Wrapper = ({ children }: { children: ReactNode }) => (
  <IntlWrapper>
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {children}
    </QueryClientProvider>
  </IntlWrapper>
);

afterEach(() => {
  vi.clearAllMocks();
});

describe("KudosButton", () => {
  it("kudosButton_giving_updatesAtOnceAndSendsThePut", async () => {
    apiFetch.mockResolvedValue(undefined);
    render(<KudosButton ascentId="a1" initial={{ count: 2, hasKudoed: false }} mode="member" />, { wrapper: Wrapper });

    await userEvent.click(screen.getByRole("button", { name: "Give kudos to this ascent" }));

    expect(screen.getByRole("button", { name: "Give kudos to this ascent" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "3 kudos" })).toBeInTheDocument();
    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("social/ascents/a1/kudos", { method: "PUT" }));
  });

  it("kudosButton_takingItBack_sendsTheDelete", async () => {
    apiFetch.mockResolvedValue(undefined);
    render(<KudosButton ascentId="a1" initial={{ count: 1, hasKudoed: true }} mode="member" />, { wrapper: Wrapper });

    await userEvent.click(screen.getByRole("button", { name: "Give kudos to this ascent" }));

    expect(screen.getByRole("button", { name: "No kudos" })).toBeDisabled();
    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("social/ascents/a1/kudos", { method: "DELETE" }));
  });

  it("kudosButton_failing_revertsAndExplains", async () => {
    apiFetch.mockRejectedValue(new ApiError({ status: 404, title: "Social.AscentNotFound" }));
    render(<KudosButton ascentId="a1" initial={{ count: 2, hasKudoed: false }} mode="member" />, { wrapper: Wrapper });

    await userEvent.click(screen.getByRole("button", { name: "Give kudos to this ascent" }));

    expect(await screen.findByText("This ascent doesn't exist or is no longer available.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Give kudos to this ascent" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "2 kudos" })).toBeInTheDocument();
  });

  it("kudosButton_doubleClick_sendsTheSecondOnlyAfterTheFirst", async () => {
    const answers: (() => void)[] = [];
    apiFetch.mockImplementation(() => new Promise<void>((resolve) => answers.push(resolve)));
    render(<KudosButton ascentId="a1" initial={{ count: 2, hasKudoed: false }} mode="member" />, { wrapper: Wrapper });

    await userEvent.dblClick(screen.getByRole("button", { name: "Give kudos to this ascent" }));

    expect(apiFetch.mock.calls.map(([, init]) => (init as RequestInit).method)).toEqual(["PUT"]);
    answers[0]?.();
    await waitFor(() =>
      expect(apiFetch.mock.calls.map(([, init]) => (init as RequestInit).method)).toEqual(["PUT", "DELETE"]),
    );
    answers[1]?.();
    expect(screen.getByRole("button", { name: "2 kudos" })).toBeInTheDocument();
  });

  it("kudosButton_doubleClickWithoutNetwork_goesBackToWhatTheServerKnows", async () => {
    apiFetch.mockRejectedValue(new TypeError("Failed to fetch"));
    render(<KudosButton ascentId="a1" initial={{ count: 2, hasKudoed: false }} mode="member" />, { wrapper: Wrapper });

    await userEvent.dblClick(screen.getByRole("button", { name: "Give kudos to this ascent" }));

    await waitFor(() => expect(apiFetch).toHaveBeenCalledTimes(2));
    expect(await screen.findByRole("button", { name: "2 kudos" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Give kudos to this ascent" })).toHaveAttribute("aria-pressed", "false");
  });

  it("kudosButton_onYourOwnAscent_isDisabledButStillShowsTheCount", () => {
    render(<KudosButton ascentId="a1" initial={{ count: 4, hasKudoed: false }} mode="own" />, { wrapper: Wrapper });

    expect(screen.getByRole("button", { name: "Give kudos to this ascent" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "4 kudos" })).toBeEnabled();
  });

  it("kudosButton_withoutSession_linksToSignInComingBack", () => {
    render(
      <KudosButton ascentId="a1" initial={{ count: 1, hasKudoed: false }} mode="anonymous" signInNext="/ascents/a1" />,
      { wrapper: Wrapper },
    );

    const link = screen.getByRole("link", { name: "Sign in to give kudos to this ascent" });
    expect(link.getAttribute("href")).toContain("/login");
    expect(link.getAttribute("href")).toContain("/ascents/a1");
  });

  it("kudosButton_theCount_opensWhoGaveKudosWithTheHiddenAccount", async () => {
    apiFetch.mockImplementation((path: string) =>
      Promise.resolve(
        path.startsWith("profiles/cards")
          ? [ana]
          : kudosPage([
              { userId: "u2", givenAtUtc: new Date(Date.now() - 60_000).toISOString() },
              { userId: null, givenAtUtc: new Date(Date.now() - 120_000).toISOString() },
            ]),
      ),
    );
    render(<KudosButton ascentId="a1" initial={{ count: 2, hasKudoed: false }} mode="member" />, { wrapper: Wrapper });

    await userEvent.click(screen.getByRole("button", { name: "2 kudos" }));

    const dialog = await screen.findByRole("dialog", { name: "Who gave kudos" });
    expect(await within(dialog).findByRole("link", { name: "Ana Peña" })).toHaveAttribute("href", "/climbers/ana");
    expect(within(dialog).getByText("Peaker account")).toBeInTheDocument();
    expect(within(dialog).getAllByRole("link")).toHaveLength(1);
    expect(apiFetch).toHaveBeenCalledWith("social/ascents/a1/kudos?page=1&size=20", undefined);
  });
});

describe("BlockedProfileNotice", () => {
  it("blockedProfileNotice_unblock_refreshesIntoTheFullProfile", async () => {
    apiFetch.mockResolvedValue(undefined);
    render(<BlockedProfileNotice userId="u2" displayName="Ana Peña" />, { wrapper: Wrapper });

    expect(screen.getByText("You've blocked this account")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Unblock" }));

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(apiFetch).toHaveBeenCalledWith("social/blocks/u2", { method: "DELETE" });
    expect(toastSuccess).toHaveBeenCalledWith("You've unblocked Ana Peña.");
  });

  it("blockedProfileNotice_alreadyUnblocked_refreshesWithoutAnError", async () => {
    apiFetch.mockRejectedValue(new ApiError({ status: 404, title: "Block.NotFound" }));
    render(<BlockedProfileNotice userId="u2" displayName="Ana Peña" />, { wrapper: Wrapper });

    await userEvent.click(screen.getByRole("button", { name: "Unblock" }));

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(toastError).not.toHaveBeenCalled();
  });
});
