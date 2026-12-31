import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IntlWrapper } from "@/test/IntlWrapper";

const pathname = vi.fn();
const apiFetch = vi.fn();

vi.mock("@/i18n/navigation", () => ({
  usePathname: () => pathname(),
  Link: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/api/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/client")>(
    "@/lib/api/client",
  );

  return { ...actual, apiFetch: (path: string) => apiFetch(path) };
});

const { Sidebar } = await import("./Sidebar");

const Wrapper = ({ children }: { children: ReactNode }) => (
  <IntlWrapper>
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {children}
    </QueryClientProvider>
  </IntlWrapper>
);

const withProfile = () => apiFetch.mockResolvedValue({ slug: "ruben" });

const withoutProfile = () => apiFetch.mockRejectedValue(new Error("no profile"));

beforeEach(() => {
  withoutProfile();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Sidebar", () => {
  it("sidebar_withoutAProfileYet_listsTheElevenSections", async () => {
    pathname.mockReturnValue("/dashboard");
    render(<Sidebar />, { wrapper: Wrapper });

    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("profiles/me"));
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Feed",
      "My activity",
      "My ascents",
      "Collections",
      "Requests",
      "Clubs",
      "Challenges",
      "Notifications",
      "Profile",
      "Account",
      "Blocked",
    ]);
  });

  it("sidebar_forAnAdmin_addsTheChallengeAdministrationLast", async () => {
    pathname.mockReturnValue("/dashboard");
    render(<Sidebar isAdmin />, { wrapper: Wrapper });

    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("profiles/me"));
    const links = screen.getAllByRole("link");
    expect(links.at(-1)).toHaveTextContent("Admin · Challenges");
    expect(links.at(-1)).toHaveAttribute("href", "/dashboard/admin/challenges");
  });

  it("sidebar_withAProfile_addsPublicProfileUnderProfile", async () => {
    withProfile();
    pathname.mockReturnValue("/dashboard");
    render(<Sidebar />, { wrapper: Wrapper });

    await waitFor(() =>
      expect(
        screen.getAllByRole("link").map((link) => link.textContent),
      ).toEqual([
        "Feed",
        "My activity",
        "My ascents",
        "Collections",
        "Requests",
        "Clubs",
        "Challenges",
        "Notifications",
        "Profile",
        "Public profile",
        "Account",
        "Blocked",
      ]),
    );
    expect(
      screen.getByRole("link", { name: "Public profile" }),
    ).toHaveAttribute("href", "/climbers/ruben");
  });

  it("sidebar_collectionsRoute_marksCollectionsAsCurrent", () => {
    pathname.mockReturnValue("/dashboard/collections/abc");
    render(<Sidebar />, { wrapper: Wrapper });

    expect(screen.getByRole("link", { name: "Collections" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "My activity" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("sidebar_dashboardRoot_marksOnlyTheDashboardAsCurrent", () => {
    pathname.mockReturnValue("/dashboard");
    render(<Sidebar />, { wrapper: Wrapper });

    expect(screen.getByRole("link", { name: "My activity" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "My ascents" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("sidebar_nestedRoute_marksItsSectionAsCurrent", () => {
    pathname.mockReturnValue("/dashboard/ascents/new");
    render(<Sidebar />, { wrapper: Wrapper });

    expect(screen.getByRole("link", { name: "My ascents" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "My activity" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("sidebar_settingsRoute_distinguishesProfileFromAccount", () => {
    pathname.mockReturnValue("/dashboard/settings/account");
    render(<Sidebar />, { wrapper: Wrapper });

    expect(screen.getByRole("link", { name: "Account" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Profile" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("sidebar_notificationsRoute_marksNotificationsAsCurrent", () => {
    pathname.mockReturnValue("/dashboard/notifications");
    render(<Sidebar />, { wrapper: Wrapper });

    expect(screen.getByRole("link", { name: "Notifications" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Notifications" })).toHaveAttribute("href", "/dashboard/notifications");
  });

  it("sidebar_blockedRoute_marksOnlyBlockedAsCurrent", () => {
    pathname.mockReturnValue("/dashboard/settings/blocked");
    render(<Sidebar />, { wrapper: Wrapper });

    expect(screen.getByRole("link", { name: "Blocked" })).toHaveAttribute(
      "href",
      "/dashboard/settings/blocked",
    );
    expect(screen.getByRole("link", { name: "Blocked" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Account" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it.each(["/", "/dashboard/feed"])("sidebar_feedOrTheHome_%s_marksFeedAsCurrent", (path) => {
    pathname.mockReturnValue(path);
    render(<Sidebar />, { wrapper: Wrapper });

    expect(screen.getByRole("link", { name: "Feed" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "My activity" })).not.toHaveAttribute("aria-current");
  });

  it("sidebar_navigation_hasAnAccessibleName", () => {
    pathname.mockReturnValue("/dashboard");
    render(<Sidebar />, { wrapper: Wrapper });

    expect(
      screen.getByRole("navigation", { name: "Main navigation" }),
    ).toBeInTheDocument();
  });

  it("sidebar_namedByAHeading_takesItsNameAndTellsWhenItNavigates", async () => {
    const onNavigate = vi.fn();
    pathname.mockReturnValue("/dashboard");
    render(
      <>
        <h2 id="heading">Your space</h2>
        <Sidebar labelledBy="heading" onNavigate={onNavigate} />
      </>,
      { wrapper: Wrapper },
    );

    expect(screen.getByRole("navigation", { name: "Your space" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("link", { name: "Feed" }));
    expect(onNavigate).toHaveBeenCalledOnce();
  });

  it("sidebar_pendingRequests_showsACappedBadgeWithAnAccessibleCount", async () => {
    apiFetch.mockImplementation((path: string) =>
      path.startsWith("social/follow-requests")
        ? Promise.resolve({ items: [], page: 1, size: 1, totalCount: 12, totalPages: 12 })
        : Promise.reject(new Error("no profile")),
    );
    pathname.mockReturnValue("/dashboard");
    render(<Sidebar />, { wrapper: Wrapper });

    expect(await screen.findByText("9+")).toBeInTheDocument();
    expect(screen.getByText("12 pending requests")).toBeInTheDocument();
    expect(apiFetch).toHaveBeenCalledWith("social/follow-requests?page=1&size=1");
  });

  it("sidebar_noPendingRequests_showsNoBadge", async () => {
    pathname.mockReturnValue("/dashboard");
    render(<Sidebar />, { wrapper: Wrapper });

    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("social/follow-requests?page=1&size=1"),
    );
    expect(screen.getByRole("link", { name: "Requests" })).toBeInTheDocument();
  });
});
