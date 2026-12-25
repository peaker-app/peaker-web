import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { IntlWrapper } from "@/test/IntlWrapper";
import type {
  ClubPeakMemberResponse,
  ClubPeakResponse,
  CursorPage,
  FeedItemResponse,
  PagedResponse,
  ProfileCardResponse,
} from "@/types/api";

const apiFetch = vi.fn();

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

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}));

const { ClubPeaksTable } = await import("./ClubPeaksTable");
const { ClubActivity } = await import("./ClubActivity");
const { ClubTabs } = await import("./ClubTabs");

const peak = (overrides: Partial<ClubPeakResponse> = {}): ClubPeakResponse => ({
  peakId: "p1",
  peakName: "Aneto",
  peakAltitudeMeters: 3404,
  memberCount: 3,
  ascentCount: 5,
  ...overrides,
});

const paged = <T,>(items: T[], overrides: Partial<PagedResponse<T>> = {}): PagedResponse<T> => ({
  items,
  page: 1,
  size: 24,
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

const feedItem = (ascentId: string, userId: string): FeedItemResponse => ({
  ascentId,
  userId,
  peakId: "p1",
  peakName: "Aneto",
  peakAltitudeMeters: 3404,
  ascentDate: "2026-07-01",
  visibility: "Public",
  registeredAtUtc: "2026-12-22T10:00:00Z",
  kudosCount: 2,
  commentCount: 0,
  hasKudoed: false,
  companionIds: [],
});

const serve = (routes: [string, unknown][]) =>
  apiFetch.mockImplementation((path: string) => {
    const match = routes.find(([prefix]) => path.startsWith(prefix));

    return match?.[1] instanceof Error ? Promise.reject(match[1]) : Promise.resolve(match?.[1]);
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

describe("ClubPeaksTable", () => {
  it("clubPeaksTable_listsPeaksWithTheirFiguresAndLinks", async () => {
    serve([["social/clubs/c1/peaks", paged([peak(), peak({ peakId: "p2", peakName: "Posets", memberCount: 1, ascentCount: 1 })])]]);
    render(<ClubPeaksTable clubId="c1" />, { wrapper: Wrapper });

    const table = await screen.findByRole("table", { name: "Peaks climbed by the club's members" });
    const rows = within(table).getAllByRole("row");
    expect(within(rows[1]!).getByRole("link", { name: "Aneto" })).toHaveAttribute("href", "/peaks/p1");
    expect(within(rows[1]!).getByText("3,404 m")).toBeInTheDocument();
    expect(within(rows[1]!).getAllByRole("cell").map((cell) => cell.textContent)).toContain("5");
    expect(screen.getAllByText("Only current members' public ascents count.")).not.toHaveLength(0);
    expect(apiFetch).toHaveBeenCalledWith("social/clubs/c1/peaks?page=1&size=24", undefined);
  });

  it("clubPeaksTable_noPublicAscents_saysSo", async () => {
    serve([["social/clubs/c1/peaks", paged([])]]);
    render(<ClubPeaksTable clubId="c1" />, { wrapper: Wrapper });

    expect(await screen.findByText("Members haven't logged any public ascents yet")).toBeInTheDocument();
  });

  it("clubPeaksTable_failure_offersARetry", async () => {
    serve([["social/clubs/c1/peaks", new ApiError({ status: 404, title: "Club.NotFound" })]]);
    render(<ClubPeaksTable clubId="c1" />, { wrapper: Wrapper });

    expect(await screen.findByRole("button", { name: /try again/i })).toBeInTheDocument();
  });

  it("clubPeaksTable_seeWho_opensTheClimbersWithPlaceholdersAndTheUnnamedCount", async () => {
    const climbers: ClubPeakMemberResponse[] = [
      { userId: "u1", ascentCount: 2, lastAscentDate: "2026-07-01" },
      { userId: null, ascentCount: 1, lastAscentDate: "2026-06-01" },
    ];
    serve([
      ["social/clubs/c1/peaks/p1/members", paged(climbers, { size: 50 })],
      ["social/clubs/c1/peaks", paged([peak({ memberCount: 3 })])],
      ["profiles/cards", [card("u1", "Ana Peña")]],
    ]);
    render(<ClubPeaksTable clubId="c1" />, { wrapper: Wrapper });

    await userEvent.click((await screen.findAllByRole("button", { name: "See who has climbed Aneto" }))[0]!);
    const dialog = await screen.findByRole("dialog", { name: "Who has climbed Aneto" });

    expect(await within(dialog).findByText("Ana Peña")).toBeInTheDocument();
    expect(within(dialog).getByText(/2 ascents · latest Jul 1, 2026/)).toBeInTheDocument();
    expect(within(dialog).getByText("Peaker account")).toBeInTheDocument();
    expect(within(dialog).getByText("And 1 more member we can't show you.")).toBeInTheDocument();
    expect(apiFetch).toHaveBeenCalledWith("social/clubs/c1/peaks/p1/members?page=1&size=50", undefined);

    await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("clubPeaksTable_manyPages_paginates", async () => {
    serve([["social/clubs/c1/peaks", paged([peak()], { totalCount: 30, totalPages: 2 })]]);
    render(<ClubPeaksTable clubId="c1" />, { wrapper: Wrapper });

    await userEvent.click(await screen.findByRole("button", { name: /next/i }));

    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("social/clubs/c1/peaks?page=2&size=24", undefined));
  });
});

describe("ClubActivity", () => {
  const page = (items: FeedItemResponse[]): CursorPage<FeedItemResponse> => ({ items, nextCursor: null });

  it("clubActivity_visitor_seesAscentsAndIsAskedToSignInForKudos", async () => {
    serve([
      ["social/clubs/c1/activity", page([feedItem("a1", "u1")])],
      ["profiles/cards", [card("u1", "Ana Peña")]],
      ["ascents/summaries", [{ id: "a1", thumbnailUrl: null }]],
    ]);
    render(<ClubActivity clubId="c1" slug="cumbres" />, { wrapper: Wrapper });

    expect(await screen.findByRole("link", { name: "Ana Peña climbed Aneto" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /sign in/i })).toHaveAttribute(
      "href",
      JSON.stringify({ pathname: "/login", query: { next: "/clubs/cumbres" } }),
    );
    expect(apiFetch).toHaveBeenCalledWith("social/clubs/c1/activity?size=20", undefined);
  });

  it("clubActivity_ownAscent_cannotBeKudoedByItsAuthor", async () => {
    serve([
      ["social/clubs/c1/activity", page([feedItem("a1", "u1")])],
      ["profiles/cards", [card("u1", "Ana Peña")]],
      ["ascents/summaries", [{ id: "a1", thumbnailUrl: null }]],
    ]);
    render(<ClubActivity clubId="c1" slug="cumbres" viewerId="u1" />, { wrapper: Wrapper });

    expect(await screen.findByRole("button", { name: /kudo/i, pressed: false })).toBeDisabled();
  });

  it("clubActivity_empty_explainsWhy", async () => {
    serve([["social/clubs/c1/activity", page([])]]);
    render(<ClubActivity clubId="c1" slug="cumbres" />, { wrapper: Wrapper });

    expect(await screen.findByText("There's no activity you can see")).toBeInTheDocument();
  });
});

describe("ClubTabs", () => {
  it("clubTabs_loadEachPanelOnlyWhenActivated", async () => {
    serve([
      ["social/clubs/c1/peaks", paged([peak()])],
      ["social/clubs/c1/activity", { items: [], nextCursor: null }],
    ]);
    render(
      <ClubTabs
        club={{
          id: "c1", slug: "cumbres", name: "Cumbres", avatarUrl: null, visibility: "Public", joinPolicy: "Open",
          memberCount: 3, isHidden: false, description: null, myRole: null, myStatus: null, isCardOnly: false,
          totalAscents: 5, distinctPeaks: 1,
        }}
      />,
      { wrapper: Wrapper },
    );

    await screen.findByRole("table");
    expect(apiFetch).not.toHaveBeenCalledWith(expect.stringContaining("activity"), undefined);

    await userEvent.click(screen.getByRole("tab", { name: "Activity" }));

    expect(await screen.findByText("There's no activity you can see")).toBeInTheDocument();
  });
});
