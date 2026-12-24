import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { IntlWrapper } from "@/test/IntlWrapper";
import type { FollowedClimberResponse, PagedResponse, ProfileCardResponse } from "@/types/api";

const apiFetch = vi.fn();
const session = vi.fn();

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: unknown; children: ReactNode }) => (
    <a href={typeof href === "string" ? href : JSON.stringify(href)} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/layout/HeaderAuthActions", () => ({
  useSessionState: () => session(),
}));

vi.mock("@/lib/api/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/client")>("@/lib/api/client");

  return { ...actual, apiFetch: (path: string, init?: RequestInit) => apiFetch(path, init) };
});

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}));

const { FollowedClimbers } = await import("./FollowedClimbers");

const climber = (userId: string, ascentCount = 1, lastAscentDate = "2026-07-01"): FollowedClimberResponse => ({
  userId,
  ascentCount,
  lastAscentDate,
});

const paged = <T,>(items: T[], overrides: Partial<PagedResponse<T>> = {}): PagedResponse<T> => ({
  items,
  page: 1,
  size: 20,
  totalCount: items.length,
  totalPages: items.length === 0 ? 0 : 1,
  ...overrides,
});

const card = (userId: string, displayName: string): ProfileCardResponse => ({
  userId,
  displayName,
  slug: userId,
  avatarUrl: null,
  visibility: "Public",
});

const serve = (routes: [string, unknown][]) =>
  apiFetch.mockImplementation((path: string) => {
    const match = routes.find(([prefix]) => path.startsWith(prefix));

    return match?.[1] instanceof Error ? Promise.reject(match[1]) : Promise.resolve(match?.[1]);
  });

const signedIn = (authenticated: boolean) => session.mockReturnValue({ data: { authenticated }, isPending: false });

const Wrapper = ({ children }: { children: ReactNode }) => (
  <IntlWrapper>
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>
  </IntlWrapper>
);

afterEach(() => {
  vi.clearAllMocks();
  apiFetch.mockReset();
});

describe("FollowedClimbers", () => {
  it("followedClimbers_withoutASession_rendersNothingAndAsksForNothing", () => {
    signedIn(false);
    const { container } = render(<FollowedClimbers peakId="p1" peakName="Aneto" />, { wrapper: Wrapper });

    expect(container).toBeEmptyDOMElement();
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it("followedClimbers_nobodyClimbedIt_saysSo", async () => {
    signedIn(true);
    serve([["social/peaks/p1/followed-climbers", paged([])]]);
    render(<FollowedClimbers peakId="p1" peakName="Aneto" />, { wrapper: Wrapper });

    expect(await screen.findByText("Nobody you follow has climbed this peak yet.")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "People you follow" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "See who" })).toBeNull();
    expect(apiFetch).toHaveBeenCalledWith("social/peaks/p1/followed-climbers?page=1&size=20", undefined);
  });

  it("followedClimbers_summary_countsEveryoneAndStacksAtMostFiveAvatars", async () => {
    signedIn(true);
    const climbers = ["u1", "u2", "u3", "u4", "u5", "u6"].map((id) => climber(id));
    serve([
      ["social/peaks/p1/followed-climbers", paged(climbers, { totalCount: 23, totalPages: 2 })],
      ["profiles/cards", climbers.map((item) => card(item.userId, item.userId.toUpperCase()))],
    ]);
    render(<FollowedClimbers peakId="p1" peakName="Aneto" />, { wrapper: Wrapper });

    expect(await screen.findByText("23 people you follow have climbed this peak")).toBeInTheDocument();
    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith(expect.stringMatching(/^profiles\/cards/), undefined));
    const cardsPath = apiFetch.mock.calls.map(([path]) => path as string).find((path) => path.startsWith("profiles/cards"));
    expect(cardsPath).toContain("u5");
    expect(cardsPath).not.toContain("u6");
  });

  it("followedClimbers_seeWho_opensTheDialogAndLoadsTheNextPage", async () => {
    signedIn(true);
    serve([
      ["social/peaks/p1/followed-climbers?page=2", paged([climber("u2")], { page: 2, totalCount: 2, totalPages: 2 })],
      ["social/peaks/p1/followed-climbers", paged([climber("u1", 2, "2026-08-01")], { totalCount: 2, totalPages: 2 })],
      ["profiles/cards", [card("u1", "Ana Peña"), card("u2", "Bea Gil")]],
    ]);
    render(<FollowedClimbers peakId="p1" peakName="Aneto" />, { wrapper: Wrapper });

    await userEvent.click(await screen.findByRole("button", { name: "See who" }));
    const dialog = await screen.findByRole("dialog", { name: "People you follow who have climbed Aneto" });

    expect(await within(dialog).findByText("Ana Peña")).toBeInTheDocument();
    expect(within(dialog).getByText(/2 ascents · latest Aug 1, 2026/)).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole("button", { name: "See more" }));

    expect(await within(dialog).findByText("Bea Gil")).toBeInTheDocument();
    expect(apiFetch).toHaveBeenCalledWith("social/peaks/p1/followed-climbers?page=2&size=20", undefined);
    expect(within(dialog).queryByRole("button", { name: "See more" })).toBeNull();
  });

  it("followedClimbers_failure_isAnnounced", async () => {
    signedIn(true);
    serve([["social/peaks/p1/followed-climbers", new ApiError({ status: 400, title: "Pagination.SizeOutOfRange" })]]);
    render(<FollowedClimbers peakId="p1" peakName="Aneto" />, { wrapper: Wrapper });

    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });
});
