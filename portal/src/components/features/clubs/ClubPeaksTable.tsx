"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Pagination } from "@/components/feedback/Pagination";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { useProblemMessage } from "@/hooks/useProblemToast";
import type { Locale } from "@/i18n/config";
import { Link } from "@/i18n/navigation";
import { apiFetch } from "@/lib/api/client";
import { clubPeaksKey, clubPeaksPath } from "@/lib/clubs/clubs";
import { formatAltitude, formatNumber } from "@/lib/format";
import type { ClubPeakResponse, PagedResponse } from "@/types/api";
import { ClubPeakMembersDialog } from "./ClubPeakMembersDialog";

type PeakChooser = (peak: ClubPeakResponse) => void;

const WhoButton = ({ peak, onChoose }: { peak: ClubPeakResponse; onChoose: PeakChooser }) => {
  const t = useTranslations("clubs.peaks");

  return (
    <Button variant="link" size="sm" className="min-h-11 px-1" aria-label={t("whoLabel", { peak: peak.peakName })} onClick={() => onChoose(peak)}>
      {t("who")}
    </Button>
  );
};

const PeakLink = ({ peak }: { peak: ClubPeakResponse }) => (
  <Link href={`/peaks/${peak.peakId}`} dir="auto" className="wrap-break-word font-medium hover:underline">
    {peak.peakName}
  </Link>
);

const PeaksGrid = ({ peaks, onChoose }: { peaks: readonly ClubPeakResponse[]; onChoose: PeakChooser }) => {
  const t = useTranslations("clubs.peaks");
  const units = useTranslations("units");
  const locale = useLocale() as Locale;

  return (
    <table className="hidden w-full border-collapse text-sm md:table">
      <caption className="sr-only">{t("caption")}</caption>
      <thead>
        <tr className="border-b border-border">
          <th scope="col" className="p-3 text-start font-medium">{t("peak")}</th>
          <th scope="col" className="p-3 text-start font-medium">{t("altitude")}</th>
          <th scope="col" aria-sort="descending" className="p-3 text-start font-medium">{t("members")}</th>
          <th scope="col" className="p-3 text-start font-medium">{t("ascents")}</th>
          <th scope="col" className="p-3 text-start font-medium"><span className="sr-only">{t("who")}</span></th>
        </tr>
      </thead>
      <tbody>
        {peaks.map((peak) => (
          <tr key={peak.peakId} className="border-b border-border">
            <td className="p-3"><PeakLink peak={peak} /></td>
            <td className="p-3 tabular-nums">{units("meters", { value: formatAltitude(locale, peak.peakAltitudeMeters) })}</td>
            <td className="p-3 tabular-nums">{formatNumber(locale, peak.memberCount)}</td>
            <td className="p-3 tabular-nums">{formatNumber(locale, peak.ascentCount)}</td>
            <td className="p-3"><WhoButton peak={peak} onChoose={onChoose} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

const PeaksCards = ({ peaks, onChoose }: { peaks: readonly ClubPeakResponse[]; onChoose: PeakChooser }) => {
  const t = useTranslations("clubs.peaks");
  const units = useTranslations("units");
  const locale = useLocale() as Locale;

  return (
    <ul className="flex flex-col gap-3 md:hidden">
      {peaks.map((peak) => (
        <li key={peak.peakId} className="flex flex-col gap-2 rounded-md border border-border bg-card p-4">
          <PeakLink peak={peak} />
          <dl className="grid grid-cols-3 gap-2 text-sm">
            <div><dt className="text-muted-foreground">{t("altitude")}</dt><dd className="tabular-nums">{units("meters", { value: formatAltitude(locale, peak.peakAltitudeMeters) })}</dd></div>
            <div><dt className="text-muted-foreground">{t("members")}</dt><dd className="tabular-nums">{formatNumber(locale, peak.memberCount)}</dd></div>
            <div><dt className="text-muted-foreground">{t("ascents")}</dt><dd className="tabular-nums">{formatNumber(locale, peak.ascentCount)}</dd></div>
          </dl>
          <div><WhoButton peak={peak} onChoose={onChoose} /></div>
        </li>
      ))}
    </ul>
  );
};

export const ClubPeaksTable = ({ clubId }: { clubId: string }) => {
  const t = useTranslations("clubs.peaks");
  const toMessage = useProblemMessage();
  const [page, setPage] = useState(1);
  const [chosen, setChosen] = useState<ClubPeakResponse | undefined>(undefined);
  const query = useQuery({
    queryKey: clubPeaksKey(clubId, page),
    queryFn: () => apiFetch<PagedResponse<ClubPeakResponse>>(clubPeaksPath(clubId, page)),
    placeholderData: keepPreviousData,
    retry: shouldRetry,
  });

  if (query.isPending) {
    return <Skeleton aria-hidden className="h-40 w-full" />;
  }

  if (query.isError) {
    return <ErrorState message={toMessage(query.error)} onRetry={() => void query.refetch()} />;
  }

  if (query.data.items.length === 0) {
    return <EmptyState title={t("empty")} description={t("onlyPublic")} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-muted-foreground">{t("onlyPublic")}</p>
      <PeaksGrid peaks={query.data.items} onChoose={setChosen} />
      <PeaksCards peaks={query.data.items} onChoose={setChosen} />
      <Pagination page={page} totalPages={query.data.totalPages} onPageChange={setPage} />
      <ClubPeakMembersDialog clubId={clubId} peak={chosen} onClose={() => setChosen(undefined)} />
    </div>
  );
};
