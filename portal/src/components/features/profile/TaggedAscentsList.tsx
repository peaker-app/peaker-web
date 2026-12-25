"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { AscentCard } from "@/components/features/ascents/AscentCard";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Pagination } from "@/components/feedback/Pagination";
import { Skeleton } from "@/components/ui/Skeleton";
import { usePagedQuery } from "@/hooks/usePagedQuery";
import { useProfileCards } from "@/hooks/useProfileCards";
import { ApiError } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { AscentFeedSummaryResponse, PagedResponse, ProfileCardResponse } from "@/types/api";

const pageSize = 20;

const isNotFound = (error: unknown): boolean => error instanceof ApiError && error.problem.status === 404;

const ListSkeleton = () => (
  <ul aria-hidden className="flex flex-col gap-3">
    {Array.from({ length: 3 }, (_, index) => (
      <li key={index}>
        <Skeleton className="h-24 w-full" />
      </li>
    ))}
  </ul>
);

const TaggedList = ({
  page,
  authors,
  onPageChange,
}: {
  page: PagedResponse<AscentFeedSummaryResponse>;
  authors: ReadonlyMap<string, ProfileCardResponse> | undefined;
  onPageChange: (page: number) => void;
}) => {
  const t = useTranslations("profile.public");

  return (
    <>
      <ul className="flex flex-col gap-3">
        {page.items.map((ascent) => {
          const author = authors?.get(ascent.userId);

          return (
            <AscentCard
              key={ascent.id}
              ascent={ascent}
              href={`/ascents/${ascent.id}`}
              meta={
                author ? (
                  <span dir="auto" className="text-sm leading-relaxed text-muted-foreground">
                    {t("taggedBy", { name: author.displayName })}
                  </span>
                ) : null
              }
            />
          );
        })}
      </ul>
      <Pagination page={page.page} totalPages={page.totalPages} onPageChange={onPageChange} />
    </>
  );
};

export const TaggedAscentsList = ({ userId }: { userId: string }) => {
  const t = useTranslations("profile.public");
  const [page, setPage] = useState(1);
  const query = usePagedQuery<AscentFeedSummaryResponse>(["ascents", "tagged", userId], endpoints.ascents.tagged(userId), {
    page,
    size: pageSize,
  });
  const authors = useProfileCards((query.data?.items ?? []).map((ascent) => ascent.userId), { keepPrevious: true });

  if (query.isPending) {
    return <ListSkeleton />;
  }

  if (query.isError) {
    return isNotFound(query.error) ? (
      <EmptyState title={t("ascentsHidden")} />
    ) : (
      <ErrorState message={t("ascentsUnavailable")} onRetry={() => void query.refetch()} />
    );
  }

  return query.data.items.length === 0 ? (
    <EmptyState title={t("taggedEmpty")} />
  ) : (
    <TaggedList page={query.data} authors={authors.data} onPageChange={setPage} />
  );
};
