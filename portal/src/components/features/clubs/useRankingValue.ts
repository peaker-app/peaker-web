"use client";

import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/config";
import { formatAltitude, formatNumber } from "@/lib/format";
import type { RankingMetric } from "@/types/api";

export const useRankingValue = (metric: RankingMetric) => {
  const units = useTranslations("units");
  const locale = useLocale() as Locale;

  return {
    value: (value: number): string =>
      metric === "AltitudeMeters" ? units("meters", { value: formatAltitude(locale, value) }) : formatNumber(locale, value),
    position: (position: number): string => formatNumber(locale, position),
  };
};
