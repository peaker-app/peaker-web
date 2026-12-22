"use client";

import { useTranslations } from "next-intl";
import { useId } from "react";
import { Label } from "@/components/ui/Label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { useRouter } from "@/i18n/navigation";
import {
  peakSortCodes,
  toQueryString,
  type PeakQuery,
  type PeakSortCode,
} from "@/app/[locale]/(public)/peaks/searchParams";

const recommendedValue = "recommended";

type SortOption = typeof recommendedValue | PeakSortCode;

const labelKeys: Record<SortOption, string> = {
  recommended: "recommended",
  "altitude-desc": "altitudeDesc",
  "altitude-asc": "altitudeAsc",
  "name-desc": "nameDesc",
  "prominence-desc": "prominenceDesc",
};

const sortOptions: readonly SortOption[] = [recommendedValue, ...peakSortCodes];

export const PeakSortSelect = ({ query }: { query: PeakQuery }) => {
  const t = useTranslations("peaks.sort");
  const router = useRouter();
  const id = useId();

  const change = (value: string) =>
    router.push(
      `/peaks${toQueryString({ ...query, sort: value === recommendedValue ? "" : value })}`,
    );

  return (
    <div className="flex items-center gap-2">
      <Label htmlFor={id} className="shrink-0 text-sm">
        {t("label")}
      </Label>
      <Select value={query.sort || recommendedValue} onValueChange={change}>
        <SelectTrigger id={id} className="w-auto min-w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {sortOptions.map((option) => (
            <SelectItem key={option} value={option}>
              {t(labelKeys[option])}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};
