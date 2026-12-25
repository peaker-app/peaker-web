import { describe, expect, it, vi } from "vitest";
import type {
  AscentFeedSummaryResponse,
  CursorPage,
  FeedItemResponse,
  ProfileCardResponse,
} from "@/types/api";
import { composeFeedEntries, feedPath, loadCursorFeedPage, loadFeedPage, type JsonFetcher } from "./feedPage";

const item = (ascentId: string, userId = "u1"): FeedItemResponse => ({
  ascentId,
  userId,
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
});

const summary = (id: string, thumbnailUrl: string | null = null): AscentFeedSummaryResponse => ({
  id,
  userId: "u1",
  peakId: "p1",
  peakName: "Aneto",
  peakAltitudeMeters: 3404,
  ascentDate: "2026-07-01",
  visibility: "Public",
  thumbnailUrl,
});

const card: ProfileCardResponse = {
  userId: "u1",
  displayName: "Ana",
  slug: "ana",
  avatarUrl: null,
  visibility: "Public",
};

const fetcherFor = (responses: Record<string, unknown>) =>
  vi.fn(<T,>(path: string): Promise<T> => {
    const key = Object.keys(responses).find((prefix) => path.startsWith(prefix));
    const value = key === undefined ? undefined : responses[key];

    return value instanceof Error || value === undefined
      ? Promise.reject(value ?? new Error(path))
      : Promise.resolve(value as T);
  });

describe("feedPage", () => {
  it("feedPath_withACursor_addsItAfterTheSize", () => {
    expect(feedPath()).toBe("social/feed?size=20");
    expect(feedPath("abc")).toBe("social/feed?size=20&cursor=abc");
  });

  it("composeFeedEntries_dropsWhatTheSummariesNoLongerReturn", () => {
    const entries = composeFeedEntries([item("a1"), item("a2")], [card], [summary("a2", "https://img/a2")]);

    expect(entries.map((entry) => entry.item.ascentId)).toEqual(["a2"]);
    expect(entries[0]?.thumbnailUrl).toBe("https://img/a2");
    expect(entries[0]?.author).toBe(card);
  });

  it("composeFeedEntries_summariesUnavailable_keepsEverythingWithoutPhotos", () => {
    const entries = composeFeedEntries([item("a1"), item("a2")], [card], undefined);

    expect(entries).toHaveLength(2);
    expect(entries.every((entry) => entry.thumbnailUrl === null)).toBe(true);
  });

  it("composeFeedEntries_cardsUnavailable_keepsTheEntriesWithoutAuthor", () => {
    const entries = composeFeedEntries([item("a1")], undefined, [summary("a1")]);

    expect(entries[0]?.author).toBeUndefined();
  });

  it("loadFeedPage_composesCardsAndSummariesInParallel", async () => {
    const page: CursorPage<FeedItemResponse> = { items: [item("a1")], nextCursor: "next" };
    const fetchJson = fetcherFor({
      "social/feed": page,
      "profiles/cards": [card],
      "ascents/summaries": [summary("a1")],
    });

    const view = await loadFeedPage(fetchJson as JsonFetcher);

    expect(view.nextCursor).toBe("next");
    expect(view.entries).toHaveLength(1);
    expect(fetchJson).toHaveBeenCalledWith("profiles/cards?ids=u1");
    expect(fetchJson).toHaveBeenCalledWith("ascents/summaries?ids=a1");
  });

  it("loadFeedPage_asksForTheCompanionsWithTheAuthorsAndShowsTheOnesWithACard", async () => {
    const page: CursorPage<FeedItemResponse> = {
      items: [{ ...item("a1"), companionIds: ["u2", "hidden"] }],
      nextCursor: null,
    };
    const luis: ProfileCardResponse = { ...card, userId: "u2", displayName: "Luis", slug: "luis" };
    const fetchJson = fetcherFor({
      "social/feed": page,
      "profiles/cards": [card, luis],
      "ascents/summaries": [summary("a1")],
    });

    const view = await loadFeedPage(fetchJson as JsonFetcher);

    expect(fetchJson).toHaveBeenCalledWith("profiles/cards?ids=u1&ids=u2&ids=hidden");
    expect(view.entries[0]?.author?.userId).toBe("u1");
    expect(view.entries[0]?.companions.map((companion) => companion.userId)).toEqual(["u2"]);
  });

  it("loadFeedPage_failingLookups_neverBreakTheFeed", async () => {
    const fetchJson = fetcherFor({
      "social/feed": { items: [item("a1")], nextCursor: null },
      "profiles/cards": new Error("account down"),
      "ascents/summaries": new Error("ascent down"),
    });

    const view = await loadFeedPage(fetchJson as JsonFetcher);

    expect(view.entries).toHaveLength(1);
    expect(view.entries[0]?.author).toBeUndefined();
  });

  it("loadFeedPage_emptyPage_asksForNothingElse", async () => {
    const fetchJson = fetcherFor({ "social/feed": { items: [], nextCursor: null } });

    await loadFeedPage(fetchJson as JsonFetcher, "cursor-1");

    expect(fetchJson).toHaveBeenCalledTimes(1);
    expect(fetchJson).toHaveBeenCalledWith("social/feed?size=20&cursor=cursor-1");
  });

  it("loadCursorFeedPage_anyCursorFeed_composesTheSameWay", async () => {
    const fetchJson = fetcherFor({
      "social/clubs/c1/activity": { items: [item("a1")], nextCursor: null },
      "profiles/cards": [card],
      "ascents/summaries": [summary("a1")],
    });

    const view = await loadCursorFeedPage(fetchJson as JsonFetcher, "social/clubs/c1/activity?size=20");

    expect(view.entries).toHaveLength(1);
    expect(fetchJson).toHaveBeenCalledWith("social/clubs/c1/activity?size=20");
  });

  it("loadFeedPage_feedFailing_propagates", async () => {
    const fetchJson = fetcherFor({ "social/feed": new Error("social down") });

    await expect(loadFeedPage(fetchJson as JsonFetcher)).rejects.toThrow("social down");
  });
});
