"use client";

import { useFormatter, useTranslations } from "next-intl";
import { ProfileCard, ProfileCardFallback } from "@/components/features/social/ProfileCard";
import { useProfileCards } from "@/hooks/useProfileCards";
import { parseDateOnly } from "@/lib/format";

export interface Climber {
  userId: string | null;
  ascentCount: number;
  lastAscentDate: string;
}

export interface ClimberListProps {
  climbers: readonly Climber[];
  unknownLabel?: string;
}

export const ClimberList = ({ climbers, unknownLabel }: ClimberListProps) => {
  const t = useTranslations("social");
  const format = useFormatter();
  const { data: cards } = useProfileCards(climbers.flatMap((climber) => (climber.userId ? [climber.userId] : [])));

  return (
    <ul className="flex max-h-96 flex-col gap-2 overflow-y-auto">
      {climbers.map((climber, index) => {
        const date = parseDateOnly(climber.lastAscentDate);
        const meta = t("climberMeta", {
          count: climber.ascentCount,
          date: date ? format.dateTime(date, { dateStyle: "medium", timeZone: "UTC" }) : climber.lastAscentDate,
        });
        const card = climber.userId ? cards?.get(climber.userId) : undefined;

        return card ? (
          <ProfileCard key={card.userId} card={card} meta={meta} />
        ) : (
          <ProfileCardFallback
            key={climber.userId ?? `unknown-${index}`}
            meta={meta}
            label={climber.userId ? undefined : unknownLabel}
          />
        );
      })}
    </ul>
  );
};
