import { buildQuery } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { shownCompanions } from "@/lib/ascents/companions";
import { cardsPath } from "@/lib/social/profileAccess";
import { fetchProfileCards } from "@/lib/social/profileCards";
import type {
  AscentFeedSummaryResponse,
  CursorPage,
  FeedItemResponse,
  ProfileCardResponse,
} from "@/types/api";

export const feedPageSize = 20;

export const feedQueryKey = ["social", "feed"] as const;

export type JsonFetcher = <T>(path: string) => Promise<T>;

export interface FeedEntry {
  item: FeedItemResponse;
  author: ProfileCardResponse | undefined;
  thumbnailUrl: string | null;
  companions: ProfileCardResponse[];
}

export interface FeedPageView {
  entries: FeedEntry[];
  nextCursor: string | null;
}

export const feedPath = (cursor?: string | null): string =>
  `${endpoints.social.feed}${buildQuery({ size: feedPageSize, cursor: cursor ?? undefined })}`;

const settle = async <T>(request: Promise<T>): Promise<T | undefined> => {
  try {
    return await request;
  } catch {
    return undefined;
  }
};

const byKey = <T>(values: readonly T[] | undefined, key: (value: T) => string) =>
  values === undefined ? undefined : new Map(values.map((value) => [key(value), value]));

export const composeFeedEntries = (
  items: readonly FeedItemResponse[],
  cards: readonly ProfileCardResponse[] | undefined,
  summaries: readonly AscentFeedSummaryResponse[] | undefined,
): FeedEntry[] => {
  const authors = byKey(cards, (card) => card.userId);
  const visible = byKey(summaries, (summary) => summary.id);

  return items
    .filter((item) => visible === undefined || visible.has(item.ascentId))
    .map((item) => ({
      item,
      author: authors?.get(item.userId),
      thumbnailUrl: visible?.get(item.ascentId)?.thumbnailUrl ?? null,
      companions: shownCompanions(item.companionIds ?? [], authors),
    }));
};

export const loadFeedPage = (fetchJson: JsonFetcher, cursor?: string | null): Promise<FeedPageView> =>
  loadCursorFeedPage(fetchJson, feedPath(cursor));

export const loadCursorFeedPage = async (fetchJson: JsonFetcher, path: string): Promise<FeedPageView> => {
  const page = await fetchJson<CursorPage<FeedItemResponse>>(path);

  if (page.items.length === 0) {
    return { entries: [], nextCursor: page.nextCursor };
  }

  const people = [...page.items.map((item) => item.userId), ...page.items.flatMap((item) => item.companionIds ?? [])];
  const [cards, summaries] = await Promise.all([
    settle(fetchProfileCards(fetchJson, people)),
    settle(fetchJson<AscentFeedSummaryResponse[]>(cardsPath(endpoints.ascents.summaries, page.items.map((item) => item.ascentId)))),
  ]);

  return { entries: composeFeedEntries(page.items, cards, summaries), nextCursor: page.nextCursor };
};
