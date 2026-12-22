"use client";

import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Pagination } from "@/components/feedback/Pagination";
import { Alert } from "@/components/ui/Alert";
import { Skeleton } from "@/components/ui/Skeleton";
import { usePagedQuery } from "@/hooks/usePagedQuery";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { ApiError } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { isSearchable, searchPageSize } from "@/lib/social/climberSearch";
import type { PagedResponse, ProfileCardResponse } from "@/types/api";
import { ProfileCard } from "./ProfileCard";

export interface ClimberSearchResultsProps {
  term: string;
  page: number;
  onPageChange: (page: number) => void;
}

const isRateLimited = (error: unknown): boolean =>
  error instanceof ApiError && error.problem.status === 429;

const ResultsSkeleton = () => (
  <ul aria-hidden className="grid grid-cols-1 gap-3 md:grid-cols-2">
    {Array.from({ length: 6 }, (_, index) => (
      <li key={index}>
        <Skeleton className="h-20 w-full" />
      </li>
    ))}
  </ul>
);

const ResultsList = ({
  results,
  page,
  onPageChange,
}: {
  results: PagedResponse<ProfileCardResponse>;
  page: number;
  onPageChange: (page: number) => void;
}) => (
  <>
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {results.items.map((card) => (
        <ProfileCard key={card.userId} card={card} />
      ))}
    </ul>
    <Pagination page={page} totalPages={results.totalPages} onPageChange={onPageChange} />
  </>
);

export const ClimberSearchResults = ({
  term,
  page,
  onPageChange,
}: ClimberSearchResultsProps) => {
  const t = useTranslations("social.search");
  const toMessage = useProblemMessage();
  const searchable = isSearchable(term);
  const query = usePagedQuery<ProfileCardResponse>(
    ["profiles", "search", term],
    endpoints.profiles.search,
    { page, size: searchPageSize, filters: { q: term }, enabled: searchable },
  );

  const body = () => {
    if (query.isPending) {
      return <ResultsSkeleton />;
    }

    if (query.isError) {
      return isRateLimited(query.error) ? (
        <Alert variant="warning" role="alert">
          {toMessage(query.error)}
        </Alert>
      ) : (
        <ErrorState message={toMessage(query.error)} onRetry={() => void query.refetch()} />
      );
    }

    return query.data.items.length === 0 ? (
      <EmptyState title={t("empty", { query: term })} description={t("emptyHint")} />
    ) : (
      <ResultsList results={query.data} page={page} onPageChange={onPageChange} />
    );
  };

  return (
    <>
      <p aria-live="polite" className="text-sm leading-relaxed text-start">
        {searchable && query.data ? t("results", { count: query.data.totalCount }) : ""}
      </p>
      {searchable ? body() : null}
    </>
  );
};
