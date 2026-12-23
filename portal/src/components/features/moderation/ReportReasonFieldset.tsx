"use client";

import { useTranslations } from "next-intl";
import { useId } from "react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/RadioGroup";
import { reportReasonValues, type ReportReason } from "@/types/api";

export interface ReportReasonFieldsetProps {
  value: ReportReason | undefined;
  onChange: (value: ReportReason) => void;
  error?: string;
}

export const ReportReasonFieldset = ({ value, onChange, error }: ReportReasonFieldsetProps) => {
  const t = useTranslations("moderation");
  const groupId = useId();
  const errorId = `${groupId}-error`;

  return (
    <fieldset className="flex flex-col gap-3" aria-describedby={error ? errorId : undefined}>
      <legend className="mb-1 text-sm leading-relaxed font-medium text-start">
        {t("report.reasonLabel")}
      </legend>
      <RadioGroup
        value={value ?? ""}
        onValueChange={(next) => onChange(next as ReportReason)}
        aria-invalid={error ? true : undefined}
      >
        {reportReasonValues.map((reason) => (
          <div key={reason} className="flex items-start gap-3">
            <RadioGroupItem value={reason} id={`${groupId}-${reason}`} className="mt-0.5" />
            <label htmlFor={`${groupId}-${reason}`} className="text-sm leading-relaxed text-start">
              {t(`reasons.${reason}`)}
            </label>
          </div>
        ))}
      </RadioGroup>
      {error ? (
        <p id={errorId} className="text-sm leading-relaxed text-destructive text-start">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
};
