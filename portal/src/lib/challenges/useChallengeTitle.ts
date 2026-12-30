"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useCallback } from "react";
import type { Locale } from "@/i18n/config";
import { challengeMonth } from "@/lib/challenges/challenges";
import { formatAltitude } from "@/lib/format";
import type { ChallengeInfo } from "@/types/api";

export type ChallengeTitleSource = Pick<ChallengeInfo, "kind" | "target" | "minAltitudeMeters" | "year" | "month">;

export const useChallengeTitle = () => {
  const t = useTranslations("challenges.title");
  const format = useFormatter();
  const locale = useLocale() as Locale;

  return useCallback(
    (challenge: ChallengeTitleSource): string =>
      t(challenge.kind, {
        target: challenge.target,
        altitude: formatAltitude(locale, challenge.minAltitudeMeters ?? 0),
        month: format.dateTime(challengeMonth(challenge), { month: "long", year: "numeric", timeZone: "UTC" }),
      }),
    [t, format, locale],
  );
};
