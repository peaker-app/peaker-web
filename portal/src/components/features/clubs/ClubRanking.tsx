"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Pagination } from "@/components/feedback/Pagination";
import { Skeleton } from "@/components/ui/Skeleton";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { useProfileCards } from "@/hooks/useProfileCards";
import { apiFetch } from "@/lib/api/client";
import { clubRankingKey, clubRankingPath, defaultRankingFilter, type ClubRankingFilter } from "@/lib/clubs/ranking";
import type { ClubRankingResponse, MyClubRankingResponse, RankingMetric } from "@/types/api";
import { ClubRankingFilters } from "./ClubRankingFilters";
import { ClubRankingTable } from "./ClubRankingTable";
import { ClubRankingToggle } from "./ClubRankingToggle";
import { useRankingValue } from "./useRankingValue";

export interface ClubRankingProps {
  clubId: string;
  viewerId?: string;
}

const useMyRankingText = (me: MyClubRankingResponse, metric: RankingMetric): string => {
  const t = useTranslations("clubs.ranking.me");
  const format = useRankingValue(metric);
  const value = format.value(me.value);

  if (!me.visible) {
    return t("hidden", { value });
  }

  return me.position === null ? t("unranked") : t("ranked", { position: format.position(me.position), value });
};

const MyRanking = ({ me, metric }: { me: MyClubRankingResponse; metric: RankingMetric }) => {
  const text = useMyRankingText(me, metric);

  return (
    <p role="status" className="rounded-md bg-muted px-4 py-3 text-sm leading-relaxed">
      {text}
    </p>
  );
};

const useClubRanking = (clubId: string, filter: ClubRankingFilter) =>
  useQuery({
    queryKey: clubRankingKey(clubId, filter),
    queryFn: () => apiFetch<ClubRankingResponse>(clubRankingPath(clubId, filter)),
    placeholderData: keepPreviousData,
    retry: shouldRetry,
  });

const RankingBody = ({ ranking, viewerId, onPageChange }: { ranking: ClubRankingResponse; viewerId?: string; onPageChange: (page: number) => void }) => {
  const t = useTranslations("clubs.ranking");
  const entries = ranking.page.items;
  const { data: cards } = useProfileCards(entries.flatMap((entry) => (entry.userId ? [entry.userId] : [])), { keepPrevious: true });

  if (entries.length === 0) {
    return <EmptyState title={t("empty")} />;
  }

  return (
    <>
      <ClubRankingTable metric={ranking.metric} entries={entries} cards={cards} viewerId={viewerId} />
      <Pagination page={ranking.page.page} totalPages={ranking.page.totalPages} onPageChange={onPageChange} />
    </>
  );
};

export const ClubRanking = ({ clubId, viewerId }: ClubRankingProps) => {
  const t = useTranslations("clubs.ranking");
  const toMessage = useProblemMessage();
  const [filter, setFilter] = useState<ClubRankingFilter>(defaultRankingFilter);
  const query = useClubRanking(clubId, filter);

  return (
    <div className="flex flex-col gap-4">
      <ClubRankingFilters
        metric={filter.metric}
        period={filter.period}
        onMetricChange={(metric) => setFilter((current) => ({ ...current, metric, page: 1 }))}
        onPeriodChange={(period) => setFilter((current) => ({ ...current, period, page: 1 }))}
      />
      <p className="text-sm leading-relaxed text-muted-foreground">
        {t("onlyPublic")}
        {filter.metric === "AltitudeMeters" ? ` ${t("altitudeHint")}` : null}
      </p>
      {query.isPending ? <Skeleton aria-hidden className="h-40 w-full" /> : null}
      {query.isError ? <ErrorState message={toMessage(query.error)} onRetry={() => void query.refetch()} /> : null}
      {query.isSuccess && query.data.me ? <MyRanking me={query.data.me} metric={query.data.metric} /> : null}
      {query.isSuccess ? (
        <RankingBody ranking={query.data} viewerId={viewerId} onPageChange={(page) => setFilter((current) => ({ ...current, page }))} />
      ) : null}
      {query.isSuccess && query.data.me ? <ClubRankingToggle clubId={clubId} visible={query.data.me.visible} /> : null}
    </div>
  );
};
