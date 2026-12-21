import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { PeakCard } from "@/components/features/peaks/PeakCard";
import { PeakPagination } from "@/components/features/peaks/PeakPagination";
import type { Locale } from "@/i18n/config";
import { ApiError } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { serverFetch } from "@/lib/api/server";
import { translateProblem, type MessageResolver } from "@/lib/api/problem";
import { loadPeaksByIds } from "@/lib/peaks/loadPeaksByIds";
import { toRankedCard } from "@/lib/peaks/rankedCard";
import { alternatesFor, noIndex } from "@/lib/seo";
import type {
  MostClimbedPeakResponse,
  PagedResponse,
  PeakListItemResponse,
} from "@/types/api";
import { pageSize, parsePeakQuery, type RawSearchParams } from "../searchParams";

const rankingPath = "/peaks/most-climbed";
const rankingRevalidateSeconds = 3600;

interface MostClimbedPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<RawSearchParams>;
}

export async function generateMetadata({
  params,
  searchParams,
}: MostClimbedPageProps): Promise<Metadata> {
  const { locale } = await params;
  const { page } = parsePeakQuery(await searchParams);
  const t = await getTranslations({ locale, namespace: "peaks.mostClimbed" });

  return {
    title: t("title"),
    description: t("subtitle"),
    alternates: alternatesFor(locale as Locale, rankingPath),
    ...(page > 1 ? { robots: noIndex() } : {}),
  };
}

const loadRanking = (page: number) =>
  serverFetch<PagedResponse<MostClimbedPeakResponse>>(
    `${endpoints.ascents.mostClimbedPeaks}?page=${page}&size=${pageSize}`,
    { revalidate: rankingRevalidateSeconds },
  );

interface RankedPeaksProps {
  ranking: PagedResponse<MostClimbedPeakResponse>;
  peaks: ReadonlyMap<string, PeakListItemResponse>;
  page: number;
}

const RankedPeaks = ({ ranking, peaks, page }: RankedPeaksProps) => {
  const t = useTranslations("peaks.mostClimbed");

  if (ranking.items.length === 0) {
    return <EmptyState title={t("empty")} description={t("emptyHint")} />;
  }

  return (
    <>
      <ol className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {ranking.items.map((entry) => (
          <PeakCard
            key={entry.peakId}
            peak={toRankedCard(entry, peaks.get(entry.peakId))}
          />
        ))}
      </ol>
      <PeakPagination
        query={{ ...parsePeakQuery({}), page }}
        totalPages={ranking.totalPages}
        path={rankingPath}
      />
    </>
  );
};

export default async function MostClimbedPage({
  params,
  searchParams,
}: MostClimbedPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const { page } = parsePeakQuery(await searchParams);
  const t = await getTranslations("peaks.mostClimbed");
  const errors = (await getTranslations("errors")) as unknown as MessageResolver;

  let ranking: PagedResponse<MostClimbedPeakResponse> | undefined;
  let failure: string | undefined;

  try {
    ranking = await loadRanking(page);
  } catch (error) {
    failure =
      error instanceof ApiError ? translateProblem(error.problem, errors) : errors("unknown");
  }

  const peaks = await loadPeaksByIds(
    ranking?.items.map((entry) => entry.peakId) ?? [],
    rankingRevalidateSeconds,
  );

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl leading-relaxed font-semibold text-start">{t("title")}</h1>
        <p className="max-w-prose leading-relaxed text-muted-foreground text-start">
          {t("subtitle")}
        </p>
      </header>
      {ranking ? (
        <RankedPeaks ranking={ranking} peaks={peaks} page={page} />
      ) : (
        <ErrorState message={failure ?? errors("unknown")} />
      )}
    </div>
  );
}
