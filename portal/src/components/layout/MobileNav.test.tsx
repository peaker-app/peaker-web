import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IntlWrapper } from "@/test/IntlWrapper";

const session = vi.fn();
const pathname = vi.fn(() => "/");
const replace = vi.fn();

vi.mock("./HeaderAuthActions", () => ({
  useSessionState: () => session(),
}));

vi.mock("@/hooks/useFreshNavigation", () => ({ useFreshNavigation: () => replace }));

vi.mock("@/i18n/navigation", () => ({
  usePathname: () => pathname(),
  Link: ({
    href,
    children,
    onClick,
    ...rest
  }: {
    href: string;
    children: ReactNode;
    onClick?: () => void;
  }) => (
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

  return { ...actual, apiFetch: () => Promise.reject(new Error("offline")) };
});

vi.mock("./LocaleSwitcher", () => ({ LocaleSwitcher: () => <span>Language</span> }));

const { MobileNav } = await import("./MobileNav");

const Wrapper = ({ children }: { children: ReactNode }) => (
  <IntlWrapper>
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {children}
    </QueryClientProvider>
  </IntlWrapper>
);

const signedInAs = (isAdmin: boolean) => session.mockReturnValue({ data: { authenticated: true, userId: "u1", isAdmin } });

const openMenu = async () => {
  render(<MobileNav />, { wrapper: Wrapper });
  await userEvent.click(screen.getByRole("button", { name: "Open menu" }));

  return screen.getByRole("dialog", { name: "Menu" });
};

const linksOf = (section: HTMLElement) => within(section).getAllByRole("link").map((link) => link.textContent);

const exploreLinks = ["Peaks", "Nearby", "Most climbed", "Climbers", "Clubs"];

beforeEach(() => {
  session.mockReturnValue({ data: { authenticated: false, userId: null, isAdmin: false } });
});

afterEach(() => {
  vi.clearAllMocks();
  pathname.mockReturnValue("/");
  vi.unstubAllGlobals();
});

describe("MobileNav", () => {
  it("mobileNav_withASession_showsExploreFirstAndThenYourSpace", async () => {
    signedInAs(false);
    const menu = await openMenu();

    const [explore, personal] = within(menu).getAllByRole("navigation");
    expect(explore).toHaveAccessibleName("Explore");
    expect(personal).toHaveAccessibleName("Your space");
    expect(linksOf(explore!)).toEqual(exploreLinks);
    expect(linksOf(personal!)).toEqual([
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

  it("mobileNav_never_showsTheOldMainNavigationTitle", async () => {
    signedInAs(false);
    const menu = await openMenu();

    expect(within(menu).queryByText("Main navigation")).toBeNull();
    expect(within(menu).queryByRole("link", { name: "Sign in" })).toBeNull();
  });

  it("mobileNav_forAnAdmin_keepsTheChallengeAdministration", async () => {
    signedInAs(true);
    const menu = await openMenu();

    expect(within(menu).getByRole("link", { name: "Admin · Challenges" })).toBeInTheDocument();
  });

  it("mobileNav_withoutASession_offersExploreAndTheAccountLinks", async () => {
    const menu = await openMenu();

    expect(linksOf(menu)).toEqual([...exploreLinks, "Sign in", "Create account"]);
    expect(within(menu).queryByText("Your space")).toBeNull();
  });

  it("mobileNav_withASession_endsWithSignOutThatClosesTheSessionAndTheMenu", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    signedInAs(false);
    const menu = await openMenu();
    const signOut = within(menu).getByRole("button", { name: "Sign out" });
    const language = within(menu).getByText("Language");
    expect(language.compareDocumentPosition(signOut) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    await userEvent.click(signOut);

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/logout", { method: "POST" });
    expect(replace).toHaveBeenCalledWith("/");
  });

  it("mobileNav_withoutASession_hasNothingToSignOutOf", async () => {
    const menu = await openMenu();

    expect(within(menu).queryByRole("button", { name: "Sign out" })).toBeNull();
  });

  it("mobileNav_onTheCurrentPage_marksItsLink", async () => {
    pathname.mockReturnValue("/peaks/nearby");
    const menu = await openMenu();

    expect(within(menu).getByRole("link", { name: "Nearby" })).toHaveAttribute("aria-current", "page");
    expect(within(menu).getByRole("link", { name: "Peaks" })).not.toHaveAttribute("aria-current");
  });

  it.each(["Peaks", "Collections"])("mobileNav_clicking_%s_closesTheMenu", async (name) => {
    signedInAs(false);
    const menu = await openMenu();

    await userEvent.click(within(menu).getByRole("link", { name }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});
