"use client";

import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCheckIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BadgeNotificationCard } from "@/components/features/notifications/BadgeNotificationCard";
import { SocialNotificationCard } from "@/components/features/notifications/SocialNotificationCard";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { useProfileCards } from "@/hooks/useProfileCards";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { ApiError, apiFetch } from "@/lib/api/client";
import { hasCode } from "@/lib/api/problem";
import { notificationsPath, notificationsQueryKey } from "@/lib/moderation/notifications";
import {
  isUnread,
  markNotificationRead,
  markNotificationsRead,
  toInboxEntries,
  unreadNotificationsKey,
  type InboxEntry,
} from "@/lib/notifications/inbox";
import type { CursorPage, NotificationResponse, ProfileCardResponse } from "@/types/api";
import { ModerationDecisionCard } from "./ModerationDecisionCard";

const isCursorInvalid = (error: unknown): boolean =>
  error instanceof ApiError && hasCode(error.problem, "Notification.CursorInvalid");

const NotificationsSkeleton = () => (
  <ul aria-hidden className="flex flex-col gap-3">
    {Array.from({ length: 3 }, (_, index) => (
      <li key={index}>
        <Skeleton className="h-24 w-full" />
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

const useLoadMore = (query: ReturnType<typeof useNotifications>, shown: readonly InboxEntry[]) => {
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

    const all = toInboxEntries(result.data?.pages.flatMap((page) => page.items) ?? []);
    setAnnouncement(t("loaded", { count: all.length - shown.length }));
    setFocusTarget(all[shown.length]?.id ?? null);
  };

  return { announcement, loadMore };
};

const useReading = () => {
  const t = useTranslations("notifications");
  const queryClient = useQueryClient();
  const toMessage = useProblemMessage();

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: unreadNotificationsKey });
    await queryClient.invalidateQueries({ queryKey: notificationsQueryKey });
  };

  const run = async (request: () => Promise<void>, success?: string) => {
    try {
      await request();

      if (success) {
        toast.success(success);
      }
    } catch (error) {
      toast.error(toMessage(error));
    }

    await refresh();
  };

  return {
    open: (entry: InboxEntry) => (isUnread(entry) ? void run(() => markNotificationRead(entry.id)) : undefined),
    markAll: (newest: InboxEntry) => void run(() => markNotificationsRead(newest.id), t("markedAll")),
  };
};

const InboxEntryCard = ({
  entry,
  actor,
  contactEmail,
  onOpen,
}: {
  entry: InboxEntry;
  actor: ProfileCardResponse | undefined;
  contactEmail: string;
  onOpen: (entry: InboxEntry) => void;
}) => {
  if (entry.kind === "social") {
    return <SocialNotificationCard entry={entry} actor={actor} onOpen={onOpen} />;
  }

  return entry.kind === "badge" ? (
    <BadgeNotificationCard entry={entry} onOpen={onOpen} />
  ) : (
    <ModerationDecisionCard entry={entry} contactEmail={contactEmail} unread={isUnread(entry)} onOpen={() => onOpen(entry)} />
  );
};

const InboxList = ({ entries, contactEmail, onOpen }: { entries: readonly InboxEntry[]; contactEmail: string; onOpen: (entry: InboxEntry) => void }) => {
  const { data: cards } = useProfileCards(entries.flatMap((entry) => (entry.kind === "social" ? [entry.actorId] : [])));

  return (
    <ul className="flex flex-col gap-3">
      {entries.map((entry) => (
        <li key={entry.id}>
          <InboxEntryCard entry={entry} actor={entry.kind === "social" ? cards?.get(entry.actorId) : undefined} contactEmail={contactEmail} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  );
};

export const NotificationsPage = ({ contactEmail }: { contactEmail: string }) => {
  const t = useTranslations("moderation.notifications");
  const inbox = useTranslations("notifications");
  const toMessage = useProblemMessage();
  const query = useNotifications();
  const entries = toInboxEntries(query.data?.pages.flatMap((page) => page.items) ?? []);
  const { announcement, loadMore } = useLoadMore(query, entries);
  const reading = useReading();
  const newest = entries[0];

  if (query.isPending) {
    return <NotificationsSkeleton />;
  }

  if (query.isError && !query.isFetchNextPageError) {
    return <ErrorState message={toMessage(query.error)} onRetry={() => void query.refetch()} />;
  }

  return (
    <div className="flex flex-col gap-4">
      {newest && entries.some(isUnread) ? (
        <Button variant="outline" size="sm" className="self-end" onClick={() => reading.markAll(newest)}>
          <CheckCheckIcon aria-hidden />
          {inbox("markAll")}
        </Button>
      ) : null}
      {entries.length === 0 && !query.hasNextPage ? (
        <EmptyState title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : (
        <InboxList entries={entries} contactEmail={contactEmail} onOpen={reading.open} />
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
