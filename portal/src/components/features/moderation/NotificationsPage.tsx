"use client";

import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { ApiError, apiFetch } from "@/lib/api/client";
import { hasCode } from "@/lib/api/problem";
import {
  notificationsPath,
  notificationsQueryKey,
  toModerationDecisions,
  type ModerationDecision,
} from "@/lib/moderation/notifications";
import type { CursorPage, NotificationResponse } from "@/types/api";
import { ModerationDecisionCard } from "./ModerationDecisionCard";

const isCursorInvalid = (error: unknown): boolean =>
  error instanceof ApiError && hasCode(error.problem, "Notification.CursorInvalid");

const NotificationsSkeleton = () => (
  <ul aria-hidden className="flex flex-col gap-3">
    {Array.from({ length: 3 }, (_, index) => (
      <li key={index}>
        <Skeleton className="h-40 w-full" />
      </li>
    ))}
  </ul>
);

const useNotifications = () => {
  const queryClient = useQueryClient();
  const query = useInfiniteQuery({
    queryKey: notificationsQueryKey,
    queryFn: ({ pageParam }) => apiFetch<CursorPage<NotificationResponse>>(notificationsPath(pageParam)),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    retry: shouldRetry,
  });

  useEffect(() => {
    if (isCursorInvalid(query.error)) {
      void queryClient.resetQueries({ queryKey: notificationsQueryKey });
    }
  }, [query.error, queryClient]);

  return query;
};

const useLoadMore = (query: ReturnType<typeof useNotifications>, shown: readonly ModerationDecision[]) => {
  const t = useTranslations("moderation.notifications");
  const [announcement, setAnnouncement] = useState("");
  const [focusTarget, setFocusTarget] = useState<string | null>(null);

  useEffect(() => {
    if (focusTarget) {
      document.getElementById(`notification-${focusTarget}`)?.focus();
    }
  }, [focusTarget]);

  const loadMore = async () => {
    const result = await query.fetchNextPage();

    if (result.isError) {
      return;
    }

    const all = toModerationDecisions(result.data?.pages.flatMap((page) => page.items) ?? []);
    setAnnouncement(t("loaded", { count: all.length - shown.length }));
    setFocusTarget(all[shown.length]?.id ?? null);
  };

  return { announcement, loadMore };
};

export const NotificationsPage = ({ contactEmail }: { contactEmail: string }) => {
  const t = useTranslations("moderation.notifications");
  const toMessage = useProblemMessage();
  const query = useNotifications();
  const decisions = toModerationDecisions(query.data?.pages.flatMap((page) => page.items) ?? []);
  const { announcement, loadMore } = useLoadMore(query, decisions);

  if (query.isPending) {
    return <NotificationsSkeleton />;
  }

  if (query.isError && !query.isFetchNextPageError) {
    return <ErrorState message={toMessage(query.error)} onRetry={() => void query.refetch()} />;
  }

  return (
    <div className="flex flex-col gap-4">
      {decisions.length === 0 && !query.hasNextPage ? (
        <EmptyState title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : (
        <ul className="flex flex-col gap-3">
          {decisions.map((entry) => (
            <li key={entry.id}>
              <ModerationDecisionCard entry={entry} contactEmail={contactEmail} />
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
    </div>
  );
};
