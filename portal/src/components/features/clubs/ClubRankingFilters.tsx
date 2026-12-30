"use client";

import { useTranslations } from "next-intl";
import { useId } from "react";
import { Label } from "@/components/ui/Label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/RadioGroup";
import { isRankingMetric, isRankingPeriod, rankingMetrics, rankingPeriods } from "@/lib/clubs/ranking";
import type { RankingMetric, RankingPeriod } from "@/types/api";

interface ChoiceGroupProps<T extends string> {
  legend: string;
  value: T;
  options: readonly T[];
  labelOf: (option: T) => string;
  onChange: (value: string) => void;
}

const ChoiceGroup = <T extends string>({ legend, value, options, labelOf, onChange }: ChoiceGroupProps<T>) => {
  const id = useId();

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <RadioGroup value={value} onValueChange={onChange} className="flex flex-row flex-wrap gap-x-5 gap-y-2">
        {options.map((option) => (
          <div key={option} className="flex min-h-11 items-center gap-2">
            <RadioGroupItem id={`${id}-${option}`} value={option} />
            <Label htmlFor={`${id}-${option}`}>{labelOf(option)}</Label>
          </div>
        ))}
      </RadioGroup>
    </fieldset>
  );
};

export interface ClubRankingFiltersProps {
  metric: RankingMetric;
  period: RankingPeriod;
  onMetricChange: (metric: RankingMetric) => void;
  onPeriodChange: (period: RankingPeriod) => void;
}

export const ClubRankingFilters = ({ metric, period, onMetricChange, onPeriodChange }: ClubRankingFiltersProps) => {
  const t = useTranslations("clubs.ranking");

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:gap-10">
      <ChoiceGroup
        legend={t("metricLabel")}
        value={metric}
        options={rankingMetrics}
        labelOf={(option) => t(`metrics.${option}`)}
        onChange={(value) => (isRankingMetric(value) ? onMetricChange(value) : undefined)}
      />
      <ChoiceGroup
        legend={t("periodLabel")}
        value={period}
        options={rankingPeriods}
        labelOf={(option) => t(`periods.${option}`)}
        onChange={(value) => (isRankingPeriod(value) ? onPeriodChange(value) : undefined)}
      />
    </div>
  );
};
