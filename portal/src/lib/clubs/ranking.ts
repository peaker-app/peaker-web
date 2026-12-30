import { apiFetch, buildQuery } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { ClubRankingVisibilityRequest, RankingMetric, RankingPeriod } from "@/types/api";

export const rankingMetrics: readonly RankingMetric[] = ["DistinctPeaks", "Ascents", "AltitudeMeters"];
export const rankingPeriods: readonly RankingPeriod[] = ["Year", "AllTime"];
export const clubRankingPageSize = 20;

export interface ClubRankingFilter {
  metric: RankingMetric;
  period: RankingPeriod;
  page: number;
}

export const defaultRankingFilter: ClubRankingFilter = { metric: "DistinctPeaks", period: "Year", page: 1 };

export const clubRankingKeyPrefix = (clubId: string) => ["social", "club-ranking", clubId] as const;

export const clubRankingKey = (clubId: string, filter: ClubRankingFilter) =>
  [...clubRankingKeyPrefix(clubId), filter.metric, filter.period, filter.page] as const;

export const clubRankingPath = (clubId: string, filter: ClubRankingFilter): string =>
  `${endpoints.social.clubRanking(clubId)}${buildQuery({ ...filter, size: clubRankingPageSize })}`;

export const isRankingMetric = (value: string): value is RankingMetric =>
  (rankingMetrics as readonly string[]).includes(value);

export const isRankingPeriod = (value: string): value is RankingPeriod =>
  (rankingPeriods as readonly string[]).includes(value);

export const setRankingVisibility = (clubId: string, visible: boolean) =>
  apiFetch<void>(endpoints.social.myClubRanking(clubId), {
    method: "PUT",
    body: JSON.stringify({ visible } satisfies ClubRankingVisibilityRequest),
  });
