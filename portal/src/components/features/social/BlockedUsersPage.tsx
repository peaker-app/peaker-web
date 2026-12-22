"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Pagination } from "@/components/feedback/Pagination";
import { Skeleton } from "@/components/ui/Skeleton";
import { usePagedQuery } from "@/hooks/usePagedQuery";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { useProfileCards } from "@/hooks/useProfileCards";
import { endpoints } from "@/lib/api/endpoints";
import { blocksKey, unblockUser } from "@/lib/social/blocks";
import type { BlockListItemResponse } from "@/types/api";
import { BlockedUserRow, type UnblockVariables } from "./BlockedUserRow";
import { useRowRemoval } from "./useRowRemoval";

const pageSize = 20;

const BlockedSkeleton = () => (
  <ul aria-hidden className="flex flex-col gap-3">
    {Array.from({ length: 3 }, (_, index) => (
      <li key={index}>
        <Skeleton className="h-20 w-full" />
      </li>
    ))}
  </ul>
);

const useUnblock = () => {
  const t = useTranslations("social.blocked");
  const [announcement, setAnnouncement] = useState("");
  const removal = useRowRemoval<UnblockVariables>({
    mutationFn: ({ userId }) => unblockUser(userId),
    queryKey: blocksKey,
    onRemoved: ({ name }) => setAnnouncement(t("unblocked", { name })),
  });

  return { ...removal, announcement };
};

export const BlockedUsersPage = () => {
  const t = useTranslations("social.blocked");
  const toMessage = useProblemMessage();
  const [page, setPage] = useState(1);
  const query = usePagedQuery<BlockListItemResponse>(blocksKey, endpoints.social.blocks, {
    page,
    size: pageSize,
  });
  const { hidden, failure, announcement, run } = useUnblock();
  const items = (query.data?.items ?? []).filter((item) => !hidden.has(item.userId));
  const cards = useProfileCards(query.data?.items.map((item) => item.userId) ?? []);

  if (query.isPending) {
    return <BlockedSkeleton />;
  }

  if (query.isError) {
    return <ErrorState message={toMessage(query.error)} onRetry={() => void query.refetch()} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <p role="status" className="text-sm leading-relaxed empty:hidden">
        {announcement}
      </p>
      <p aria-live="polite" className="text-sm leading-relaxed text-destructive empty:hidden">
        {failure ?? (cards.isError ? t("cardsUnavailable") : "")}
      </p>
      {items.length === 0 ? (
        <EmptyState title={t("empty.title")} description={t("empty.description")} />
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <BlockedUserRow
              key={item.userId}
              item={item}
              card={cards.data?.get(item.userId)}
              onUnblock={run}
            />
          ))}
        </ul>
      )}
      <Pagination page={page} totalPages={query.data.totalPages} onPageChange={setPage} />
    </div>
  );
};
