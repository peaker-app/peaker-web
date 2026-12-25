"use client";

import { XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { ProfileAvatar } from "@/components/features/profile/ProfileAvatar";
import { Button } from "@/components/ui/Button";
import type { ProfileCardResponse } from "@/types/api";
import { CompanionSearch } from "./CompanionSearch";

export interface CompanionsPickerProps {
  inputId: string;
  value: readonly ProfileCardResponse[];
  onChange: (value: ProfileCardResponse[]) => void;
  max: number;
  disabled: boolean;
  excludedIds?: readonly string[];
  describedBy?: string;
  invalid?: boolean;
}

const CompanionChip = ({
  card,
  disabled,
  onRemove,
}: {
  card: ProfileCardResponse;
  disabled: boolean;
  onRemove: () => void;
}) => {
  const t = useTranslations("ascentForm.tagged");

  return (
    <li className="flex min-w-0 items-center gap-2 rounded-full border border-border bg-card py-1 ps-1 pe-2">
      <ProfileAvatar displayName={card.displayName} avatarUrl={card.avatarUrl} alt="" size="sm" />
      <span dir="auto" className="truncate text-sm font-medium">{card.displayName}</span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={disabled}
        aria-label={t("remove", { name: card.displayName })}
        onClick={onRemove}
      >
        <XIcon aria-hidden className="size-4" />
      </Button>
    </li>
  );
};

export const CompanionsPicker = ({
  inputId,
  value,
  onChange,
  max,
  disabled,
  excludedIds = [],
  describedBy,
  invalid,
}: CompanionsPickerProps) => {
  const t = useTranslations("ascentForm.tagged");
  const full = value.length >= max;

  return (
    <div className="flex flex-col gap-3">
      <CompanionSearch
        inputId={inputId}
        excludedIds={[...excludedIds, ...value.map((card) => card.userId)]}
        disabled={disabled || full}
        describedBy={describedBy}
        invalid={invalid}
        onPick={(card) => onChange([...value, card])}
      />

      {value.length > 0 ? (
        <ul aria-label={t("selectedLabel")} className="flex flex-wrap gap-2">
          {value.map((card) => (
            <CompanionChip
              key={card.userId}
              card={card}
              disabled={disabled}
              onRemove={() => onChange(value.filter((chosen) => chosen.userId !== card.userId))}
            />
          ))}
        </ul>
      ) : null}

      <p className="text-sm leading-relaxed text-muted-foreground" aria-live="polite">
        {full ? t("full", { max }) : t("counter", { count: value.length, max })}
      </p>
    </div>
  );
};
