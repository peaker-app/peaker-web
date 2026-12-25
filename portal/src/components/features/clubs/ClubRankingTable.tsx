"use client";

import { useTranslations } from "next-intl";
import { ProfileAvatar } from "@/components/features/profile/ProfileAvatar";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { ClubRankingEntryResponse, ProfileCardResponse, RankingMetric } from "@/types/api";
import { useRankingValue } from "./useRankingValue";

export interface ClubRankingTableProps {
  metric: RankingMetric;
  entries: readonly ClubRankingEntryResponse[];
  cards: ReadonlyMap<string, ProfileCardResponse> | undefined;
  viewerId?: string;
}

const ClimberName = ({ entry, card }: { entry: ClubRankingEntryResponse; card: ProfileCardResponse | undefined }) => {
  const clubs = useTranslations("clubs.members");
  const social = useTranslations("social.card");

  if (card) {
    return (
      <span className="flex min-w-0 items-center gap-3">
        <ProfileAvatar displayName={card.displayName} avatarUrl={card.avatarUrl} alt="" size="sm" />
        <Link href={`/climbers/${card.slug}`} dir="auto" className="wrap-break-word font-medium hover:underline">
          {card.displayName}
        </Link>
      </span>
    );
  }

  return <span className="text-muted-foreground">{entry.userId ? social("unavailable") : clubs("unknown")}</span>;
};

const rowKey = (entry: ClubRankingEntryResponse, index: number) => entry.userId ?? `unknown-${index}`;

const cardOf = (cards: ClubRankingTableProps["cards"], entry: ClubRankingEntryResponse) =>
  entry.userId ? cards?.get(entry.userId) : undefined;

export const ClubRankingTable = ({ metric, entries, cards, viewerId }: ClubRankingTableProps) => {
  const t = useTranslations("clubs.ranking");
  const format = useRankingValue(metric);
  const isMine = (entry: ClubRankingEntryResponse) => viewerId !== undefined && entry.userId === viewerId;

  return (
    <>
      <table className="hidden w-full border-collapse text-sm md:table">
        <caption className="sr-only">{t("caption", { metric: t(`metrics.${metric}`) })}</caption>
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className="w-20 p-3 text-start font-medium">{t("position")}</th>
            <th scope="col" className="p-3 text-start font-medium">{t("climber")}</th>
            <th scope="col" aria-sort="descending" className="p-3 text-end font-medium">{t(`metrics.${metric}`)}</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry, index) => (
            <tr key={rowKey(entry, index)} className={cn("border-b border-border", isMine(entry) && "bg-accent")} aria-current={isMine(entry) ? "true" : undefined}>
              <td className="p-3 font-semibold tabular-nums">{format.position(entry.position)}</td>
              <td className="p-3"><ClimberName entry={entry} card={cardOf(cards, entry)} /></td>
              <td className="p-3 text-end tabular-nums">{format.value(entry.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ol className="flex flex-col gap-2 md:hidden" aria-label={t("caption", { metric: t(`metrics.${metric}`) })}>
        {entries.map((entry, index) => (
          <li
            key={rowKey(entry, index)}
            className={cn("flex items-center gap-3 rounded-md border border-border bg-card p-3", isMine(entry) && "border-primary bg-accent")}
            aria-current={isMine(entry) ? "true" : undefined}
          >
            <span className="w-8 shrink-0 text-center font-semibold tabular-nums">
              <span className="sr-only">{t("position")} </span>
              {format.position(entry.position)}
            </span>
            <span className="min-w-0 flex-1"><ClimberName entry={entry} card={cardOf(cards, entry)} /></span>
            <span className="shrink-0 text-sm tabular-nums">{format.value(entry.value)}</span>
          </li>
        ))}
      </ol>
    </>
  );
};
