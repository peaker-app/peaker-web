"use client";

import { useFormatter, useTranslations } from "next-intl";
import { parseDateOnly } from "@/lib/format";
import { useChallengeTitle } from "@/lib/challenges/useChallengeTitle";
import type { ChallengeResponse } from "@/types/api";
import { BadgeMark } from "./BadgeMark";
import { ChallengeActions } from "./ChallengeActions";
import { ChallengeProgressBar } from "./ChallengeProgressBar";

export const ChallengeCard = ({ item, today }: { item: ChallengeResponse; today: string }) => {
  const t = useTranslations("challenges.card");
  const format = useFormatter();
  const title = useChallengeTitle();
  const { challenge, me } = item;
  const day = (value: string) => {
    const date = parseDateOnly(value);

    return date ? format.dateTime(date, { day: "numeric", month: "long", timeZone: "UTC" }) : value;
  };

  return (
    <li className="flex flex-col gap-3 rounded-md border border-border bg-card p-4">
      <div className="flex flex-col gap-1">
        <h3 className="font-medium text-start">{title(challenge)}</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t("dates", { start: day(challenge.startsOn), end: day(challenge.endsOn) })}
          {" · "}
          {t("participants", { count: item.participants })}
        </p>
      </div>
      {me ? <ChallengeProgressBar progress={me.progress} target={challenge.target} label={t("progressLabel")} /> : null}
      {me?.badgeEarnedAtUtc ? <BadgeMark earnedAtUtc={me.badgeEarnedAtUtc} /> : null}
      <div className="flex flex-wrap gap-2">
        <ChallengeActions challengeId={challenge.id} joined={me !== null} open={today <= challenge.endsOn} />
      </div>
    </li>
  );
};
