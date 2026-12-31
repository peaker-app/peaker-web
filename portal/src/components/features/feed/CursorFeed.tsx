"use client";

import { useInfiniteQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { ApiError, apiFetch } from "@/lib/api/client";
import { hasCode } from "@/lib/api/problem";
import { loadCursorFeedPage, type FeedEntry, type FeedPageView, type JsonFetcher } from "@/lib/feed/feedPage";
import type { KudoMode } from "@/lib/social/kudos";
import { FeedItem, feedEntryId } from "./FeedItem";

const feedStaleTime = 30_000;

const clientFetcher: JsonFetcher = <T,>(path: string) => apiFetch<T>(path);

const isCursorInvalid = (error: unknown): boolean =>
  error instanceof ApiError && hasCode(error.problem, "Feed.CursorInvalid");

export interface CursorFeedProps {
  queryKey: QueryKey;
  pathFor: (cursor: string | null) => string;
  empty: ReactNode;
  initialPage?: FeedPageView | null;
  kudoModeFor?: (entry: FeedEntry) => KudoMode;
  signInNext?: string;
  renderFooter?: (entries: readonly FeedEntry[]) => ReactNode;
}

const FeedSkeleton = () => (
  <ul aria-hidden className="flex flex-col gap-3">
    {Array.from({ length: 3 }, (_, index) => (
      <li key={index}>
        <Skeleton className="h-24 w-full" />
      </li>
    ))}
  </ul>
);

const useCursorFeed = ({ queryKey, pathFor, initialPage }: Pick<CursorFeedProps, "queryKey" | "pathFor" | "initialPage">) => {
  const queryClient = useQueryClient();
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => loadCursorFeedPage(clientFetcher, pathFor(pageParam)),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    initialData: initialPage ? { pages: [initialPage], pageParams: [null] } : undefined,
    staleTime: feedStaleTime,
    retry: shouldRetry,
  });

  useEffect(() => {
    if (isCursorInvalid(query.error)) {
      void queryClient.resetQueries({ queryKey });
    }
  }, [query.error, queryClient, queryKey]);

  return query;
};

const useLoadMore = (query: ReturnType<typeof useCursorFeed>, currentCount: number) => {
  const t = useTranslations("feed");
  const [announcement, setAnnouncement] = useState("");
  const [focusTarget, setFocusTarget] = useState<string | null>(null);

  useEffect(() => {
    if (focusTarget) {
      document.getElementById(feedEntryId(focusTarget))?.focus();
    }
  }, [focusTarget]);

  const loadMore = async () => {
    const result = await query.fetchNextPage();

    if (result.isError) {
      return;
    }

    const entries = result.data?.pages.flatMap((page) => page.entries) ?? [];
    setAnnouncement(t("loaded", { count: entries.length - currentCount }));
    setFocusTarget(entries[currentCount]?.item.ascentId ?? null);
  };

  return { announcement, loadMore };
};

export const CursorFeed = ({ empty, kudoModeFor, signInNext, renderFooter, ...source }: CursorFeedProps) => {
  const t = useTranslations("feed");
  const toMessage = useProblemMessage();
  const query = useCursorFeed(source);
  const entries = query.data?.pages.flatMap((page) => page.entries) ?? [];
  const { announcement, loadMore } = useLoadMore(query, entries.length);

  if (query.isPending) {
    return <FeedSkeleton />;
  }

  if (query.isError && !query.isFetchNextPageError) {
    return <ErrorState message={toMessage(query.error)} onRetry={() => void query.refetch()} />;
  }

  return (
    <div className="flex flex-col gap-4">
      {entries.length === 0 && !query.hasNextPage ? (
        empty
      ) : (
        <ul className="flex flex-col gap-3">
          {entries.map((entry) => (
            <li key={entry.item.ascentId}>
              <FeedItem entry={entry} kudoMode={kudoModeFor?.(entry)} signInNext={signInNext} />
            </li>
          ))}
        </ul>
      )}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      {query.isFetchNextPageError ? (
        <p role="alert" className="text-sm leading-relaxed text-destructive">
          {toMessage(query.error)}
        </p>
      ) : null}
      {query.hasNextPage ? (
        <Button variant="outline" className="self-center" disabled={query.isFetchingNextPage} onClick={() => void loadMore()}>
          {query.isFetchingNextPage ? t("loadingMore") : t("loadMore")}
        </Button>
      ) : null}
      {renderFooter?.(entries)}
    </div>
  );
};
