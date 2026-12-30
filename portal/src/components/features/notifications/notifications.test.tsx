import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IntlWrapper } from "@/test/IntlWrapper";
import type { CursorPage, NotificationResponse, ProfileCardResponse } from "@/types/api";

const apiFetch = vi.fn();
const toastSuccess = vi.fn();
const toastError = vi.fn();

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, onClick, ...rest }: { href: string; children: ReactNode; onClick?: () => void }) => (
    <a
      href={href}
      onClick={(event) => {
        event.preventDefault();
        onClick?.();
      }}
      {...rest}
    >
      {children}
    </a>
  ),
}));

vi.mock("@/lib/api/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/client")>("@/lib/api/client");

  return { ...actual, apiFetch: (path: string, init?: RequestInit) => apiFetch(path, init) };
});

vi.mock("sonner", () => ({
  toast: { success: (message: string) => toastSuccess(message), error: (message: string) => toastError(message) },
}));

const { NotificationsPage } = await import("@/components/features/moderation/NotificationsPage");
const { NotificationBell } = await import("@/components/layout/NotificationBell");

const ana: ProfileCardResponse = { userId: "u2", displayName: "Ana Peña", slug: "ana", avatarUrl: null, visibility: "Public" };

const item = (id: string, type: string, payload: unknown, readAtUtc: string | null = null): NotificationResponse => ({
  id,
  type,
  actorId: "u2",
  subjectType: "Ascent",
  subjectId: "a1",
  payload,
  createdAtUtc: "2026-12-24T10:00:00Z",
  readAtUtc,
});

const serve = (items: NotificationResponse[], unread = 0) =>
  apiFetch.mockImplementation((path: string, init?: RequestInit) => {
    if (init?.method === "POST") {
      return Promise.resolve(undefined);
    }

    if (path.startsWith("profiles/cards")) {
      return Promise.resolve([ana]);
    }

    if (path.startsWith("social/notifications/unread-count")) {
      return Promise.resolve({ count: unread });
    }

    return Promise.resolve({ items, nextCursor: null } satisfies CursorPage<NotificationResponse>);
  });

const Wrapper = ({ children }: { children: ReactNode }) => (
  <IntlWrapper>
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>
  </IntlWrapper>
);

afterEach(() => {
  vi.clearAllMocks();
  apiFetch.mockReset();
});

describe("NotificationsPage · social", () => {
  it("notificationsPage_socialTypes_showTheActorAndLinkToTheirOrigin", async () => {
    serve([
      item("n1", "KudoReceived", { peakName: "Aneto" }),
      item("n2", "CommentReceived", { peakName: "Aneto", ascentId: "a1" }, "2026-12-24T11:00:00Z"),
      item("n3", "ClubInvitation", { clubName: "Cumbres", clubSlug: "cumbres" }),
      item("n4", "FollowRequested", {}),
    ]);
    render(<NotificationsPage contactEmail="hola@peaker.es" />, { wrapper: Wrapper });

    expect(await screen.findByRole("link", { name: "Ana Peña gave kudos to your ascent of Aneto" })).toHaveAttribute("href", "/dashboard/ascents/a1");
    expect(screen.getByRole("link", { name: "Ana Peña commented on your ascent of Aneto" })).toHaveAttribute("href", "/dashboard/ascents/a1#comments");
    expect(screen.getByRole("link", { name: "Ana Peña invited you to join Cumbres" })).toHaveAttribute("href", "/dashboard/clubs");
    expect(screen.getByRole("link", { name: "Ana Peña wants to follow you" })).toHaveAttribute("href", "/dashboard/requests");
    expect(screen.getAllByText("unread")).toHaveLength(3);
  });

  it("notificationsPage_openingAnUnreadOne_marksItRead", async () => {
    serve([item("n1", "KudoReceived", { peakName: "Aneto" })]);
    render(<NotificationsPage contactEmail="hola@peaker.es" />, { wrapper: Wrapper });

    await userEvent.click(await screen.findByRole("link", { name: /gave kudos/ }));

    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("social/notifications/n1/read", { method: "POST" }));
  });

  it("notificationsPage_openingAReadOne_doesNotCallTheApi", async () => {
    serve([item("n1", "KudoReceived", { peakName: "Aneto" }, "2026-12-24T11:00:00Z")]);
    render(<NotificationsPage contactEmail="hola@peaker.es" />, { wrapper: Wrapper });

    await userEvent.click(await screen.findByRole("link", { name: /gave kudos/ }));

    expect(apiFetch).not.toHaveBeenCalledWith(expect.stringContaining("/read"), expect.anything());
    expect(screen.queryByRole("button", { name: "Mark all as read" })).toBeNull();
  });

  it("notificationsPage_markAll_sendsTheNewestId", async () => {
    serve([item("n9", "NewFollower", {}), item("n1", "KudoReceived", { peakName: "Aneto" })]);
    render(<NotificationsPage contactEmail="hola@peaker.es" />, { wrapper: Wrapper });

    await userEvent.click(await screen.findByRole("button", { name: "Mark all as read" }));

    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("social/notifications/read", { method: "POST", body: JSON.stringify({ upTo: "n9" }) }),
    );
    expect(toastSuccess).toHaveBeenCalledWith("All notifications are read.");
  });

  it("notificationsPage_markFailing_showsTheProblem", async () => {
    serve([item("n1", "KudoReceived", { peakName: "Aneto" })]);
    render(<NotificationsPage contactEmail="hola@peaker.es" />, { wrapper: Wrapper });
    await screen.findByRole("link", { name: /gave kudos/ });
    const base = apiFetch.getMockImplementation();
    apiFetch.mockImplementation((path: string, init?: RequestInit) =>
      init?.method === "POST" ? Promise.reject(new Error("boom")) : base?.(path, init),
    );

    await userEvent.click(screen.getByRole("button", { name: "Mark all as read" }));

    await waitFor(() => expect(toastError).toHaveBeenCalled());
  });

  it("notificationsPage_unknownActor_stillReadsWell", async () => {
    serve([{ ...item("n1", "NewFollower", {}), actorId: "u9" }]);
    render(<NotificationsPage contactEmail="hola@peaker.es" />, { wrapper: Wrapper });

    const article = await screen.findByRole("article");
    expect(within(article).getByText("Climber unavailable started following you")).toBeInTheDocument();
    expect(within(article).queryByRole("link")).toBeNull();
  });
});

describe("NotificationBell", () => {
  it("notificationBell_withUnread_saysHowManyInItsLabel", async () => {
    serve([], 3);
    render(<NotificationBell />, { wrapper: Wrapper });

    expect(await screen.findByRole("link", { name: "Notifications, 3 unread" })).toHaveAttribute("href", "/dashboard/notifications");
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("notificationBell_nothingUnread_hasNoBadge", async () => {
    serve([], 0);
    render(<NotificationBell />, { wrapper: Wrapper });

    expect(await screen.findByRole("link", { name: "Notifications" })).toBeInTheDocument();
    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("social/notifications/unread-count", undefined));
  });
});
