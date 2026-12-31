import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import type { FeedEntry, FeedPageView } from "@/lib/feed/feedPage";
import { IntlWrapper } from "@/test/IntlWrapper";
import type { FeedItemResponse } from "@/types/api";

const apiFetch = vi.fn();
const session = vi.fn(() => ({ data: { authenticated: false }, isPending: false }));

vi.mock("@/components/layout/HeaderAuthActions", () => ({
  useSessionState: () => session(),
}));

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/api/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/client")>("@/lib/api/client");

  return { ...actual, apiFetch: (path: string) => apiFetch(path) };
});

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}));

const { FeedPage } = await import("./FeedPage");
const { FeedItem } = await import("./FeedItem");

const item = (ascentId: string, overrides: Partial<FeedItemResponse> = {}): FeedItemResponse => ({
  ascentId,
  userId: "u1",
  peakId: "p1",
  peakName: "Aneto",
  peakAltitudeMeters: 3404,
  ascentDate: "2026-07-01",
  visibility: "Public",
  registeredAtUtc: "2026-12-22T10:00:00Z",
  kudosCount: 0,
  commentCount: 0,
  hasKudoed: false,
  companionIds: [],
  ...overrides,
});

const entry = (ascentId: string, overrides: Partial<FeedItemResponse> = {}): FeedEntry => ({
  item: item(ascentId, overrides),
  author: { userId: "u1", displayName: "Ana Peña", slug: "ana", avatarUrl: null, visibility: "Public" },
  thumbnailUrl: null,
  companions: [],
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
  session.mockReturnValue({ data: { authenticated: false }, isPending: false });
});

describe("FeedItem", () => {
  it("feedItem_isAnArticleNamedAfterWhoClimbedWhat", () => {
    render(<FeedItem entry={entry("a1")} />, { wrapper: Wrapper });

    expect(screen.getByRole("article", { name: "Ana Peña climbed Aneto" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ana Peña climbed Aneto" })).toHaveAttribute("href", "/ascents/a1");
    expect(screen.getByRole("link", { name: "Ana Peña" })).toHaveAttribute("href", "/climbers/ana");
  });

  it("feedItem_commentCount_linksToTheThread", () => {
    render(<FeedItem entry={entry("a1", { commentCount: 3 })} />, { wrapper: Wrapper });

    expect(screen.getByRole("link", { name: "3 comments" })).toHaveAttribute("href", "/ascents/a1#comments");
  });

  it("feedItem_withoutComments_invitesToComment", () => {
    render(<FeedItem entry={entry("a1")} />, { wrapper: Wrapper });

    expect(screen.getByRole("link", { name: "Comment" })).toHaveAttribute("href", "/ascents/a1#comments");
  });

  it("feedItem_followersOnly_isBadged", () => {
    render(<FeedItem entry={entry("a1", { visibility: "FollowersOnly" })} />, { wrapper: Wrapper });

    expect(screen.getByText("Followers only")).toBeInTheDocument();
  });

  it("feedItem_public_hasNoBadge", () => {
    render(<FeedItem entry={entry("a1")} />, { wrapper: Wrapper });

    expect(screen.queryByText("Public")).toBeNull();
  });

  it("feedItem_withAPhoto_describesIt", () => {
    render(<FeedItem entry={{ ...entry("a1"), thumbnailUrl: "https://img/a1" }} />, { wrapper: Wrapper });

    expect(screen.getByAltText("Photo of Ana Peña's ascent of Aneto")).toHaveAttribute("src", "https://img/a1");
  });

  it("feedItem_withoutTheAuthorCard_usesTheFallbackName", () => {
    render(<FeedItem entry={{ ...entry("a1"), author: undefined }} />, { wrapper: Wrapper });

    expect(screen.getByRole("article", { name: "Climber unavailable climbed Aneto" })).toBeInTheDocument();
  });
});

describe("FeedPage", () => {
  const firstPage: FeedPageView = { entries: [entry("a1"), entry("a2")], nextCursor: "c1" };

  const respondWithSecondPage = () =>
    apiFetch.mockImplementation((path: string) => {
      if (path.startsWith("social/feed")) {
        return Promise.resolve({ items: [item("a3")], nextCursor: null });
      }

      return Promise.resolve(path.startsWith("profiles/cards") ? [] : [{ id: "a3", thumbnailUrl: null }]);
    });

  it("feedPage_rendersTheServerPageWithoutFetching", () => {
    render(<FeedPage initialPage={firstPage} />, { wrapper: Wrapper });

    expect(screen.getAllByRole("article")).toHaveLength(2);
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it("feedPage_loadMore_appendsFocusesTheFirstNewEntryAndAnnouncesIt", async () => {
    respondWithSecondPage();
    render(<FeedPage initialPage={firstPage} />, { wrapper: Wrapper });

    await userEvent.click(screen.getByRole("button", { name: "Load more" }));

    await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(3));
    expect(apiFetch).toHaveBeenCalledWith("social/feed?size=20&cursor=c1");
    await waitFor(() => expect(document.activeElement).toBe(screen.getAllByRole("article")[2]));
    expect(screen.getByText("1 new entry")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Load more" })).toBeNull();
  });

  it("feedPage_empty_invitesToFindClimbers", () => {
    render(<FeedPage initialPage={{ entries: [], nextCursor: null }} />, { wrapper: Wrapper });

    expect(screen.getByText("Your feed is empty")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Find climbers" })).toHaveAttribute("href", "/climbers");
  });

  it("feedPage_empty_suggestsWhoToFollow", async () => {
    session.mockReturnValue({ data: { authenticated: true }, isPending: false });
    apiFetch.mockImplementation((path: string) =>
      Promise.resolve(
        path.startsWith("social/suggestions")
          ? [{ userId: "u1", peaksInCommon: 2, sameZone: false }]
          : [{ userId: "u1", displayName: "Ana Peña", slug: "ana", avatarUrl: null, visibility: "Public" }],
      ),
    );
    render(<FeedPage initialPage={{ entries: [], nextCursor: null }} />, { wrapper: Wrapper });

    expect(await screen.findByRole("region", { name: "Who to follow" })).toBeInTheDocument();
    expect(screen.getByText("2 peaks in common")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ana Peña" })).toHaveAttribute("href", "/climbers/ana");
  });

  const mine = entry("mine", { userId: "me", visibility: "Private" });

  const suggesting = () => {
    session.mockReturnValue({ data: { authenticated: true }, isPending: false });
    apiFetch.mockImplementation((path: string) =>
      Promise.resolve(
        path.startsWith("social/suggestions")
          ? [{ userId: "u1", peaksInCommon: 2, sameZone: false }]
          : [{ userId: "u1", displayName: "Ana Peña", slug: "ana", avatarUrl: null, visibility: "Public" }],
      ),
    );
  };

  it("feedPage_myOwnAscent_isBadgedAndCannotBeKudoedByMe", () => {
    render(<FeedPage initialPage={{ entries: [mine, entry("a1")], nextCursor: null }} viewerId="me" />, { wrapper: Wrapper });

    const [own, theirs] = screen.getAllByRole("article");
    expect(within(own!).getByText("Private")).toBeInTheDocument();
    expect(within(own!).getByRole("button", { name: "Give kudos to this ascent" })).toBeDisabled();
    expect(within(theirs!).getByRole("button", { name: "Give kudos to this ascent" })).toBeEnabled();
  });

  it("feedPage_withOnlyMyAscents_suggestsWhoToFollowUnderneath", async () => {
    suggesting();
    render(<FeedPage initialPage={{ entries: [mine], nextCursor: null }} viewerId="me" />, { wrapper: Wrapper });

    const suggestions = await screen.findByRole("region", { name: "Who to follow" });
    const position = screen.getByRole("article").compareDocumentPosition(suggestions);
    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("feedPage_withSomeoneElsesAscent_doesNotSuggest", () => {
    suggesting();
    render(<FeedPage initialPage={{ entries: [mine, entry("a1")], nextCursor: null }} viewerId="me" />, { wrapper: Wrapper });

    expect(screen.queryByRole("region", { name: "Who to follow" })).toBeNull();
    expect(apiFetch).not.toHaveBeenCalledWith(expect.stringMatching(/^social\/suggestions/));
  });

  it("feedPage_withoutServerPage_fetchesTheFirstOne", async () => {
    apiFetch.mockImplementation((path: string) =>
      Promise.resolve(path.startsWith("social/feed") ? { items: [], nextCursor: null } : []),
    );
    render(<FeedPage initialPage={null} />, { wrapper: Wrapper });

    expect(await screen.findByText("Your feed is empty")).toBeInTheDocument();
    expect(apiFetch).toHaveBeenCalledWith("social/feed?size=20");
  });

  it("feedPage_feedFailing_offersARetry", async () => {
    apiFetch.mockRejectedValue(new ApiError({ status: 403, title: "Forbidden" }));
    render(<FeedPage initialPage={null} />, { wrapper: Wrapper });

    expect(await screen.findByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("feedPage_staleCursor_reloadsFromTheStart", async () => {
    apiFetch.mockImplementation((path: string) =>
      path.includes("cursor=")
        ? Promise.reject(new ApiError({ status: 400, title: "Feed.CursorInvalid" }))
        : Promise.resolve(path.startsWith("social/feed") ? { items: [], nextCursor: null } : []),
    );
    render(<FeedPage initialPage={firstPage} />, { wrapper: Wrapper });

    await userEvent.click(screen.getByRole("button", { name: "Load more" }));

    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("social/feed?size=20"));
  });
});
