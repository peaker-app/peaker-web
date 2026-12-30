"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useId, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { FormField } from "@/components/forms/FormField";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/RadioGroup";
import { useTranslateProblem } from "@/hooks/useProblemToast";
import { ApiError } from "@/lib/api/client";
import { challengeKinds, challengeLimits, needsAltitude, parseMonthValue, publishChallenge } from "@/lib/challenges/challenges";
import { useChallengeTitle } from "@/lib/challenges/useChallengeTitle";
import type { ChallengeKind } from "@/types/api";

export interface ChallengeFormValues {
  month: string;
  kind: ChallengeKind;
  target: string;
  altitude: string;
}

const KindField = ({ value, onChange }: { value: ChallengeKind; onChange: (kind: ChallengeKind) => void }) => {
  const t = useTranslations("challenges.admin.form");
  const groupId = useId();

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-sm leading-relaxed font-medium text-start">{t("kind")}</legend>
      <RadioGroup value={value} onValueChange={(next) => onChange(next as ChallengeKind)}>
        {challengeKinds.map((kind) => (
          <div key={kind} className="flex items-center gap-3">
            <RadioGroupItem value={kind} id={`${groupId}-${kind}`} />
            <label htmlFor={`${groupId}-${kind}`} className="text-start">{t(`kinds.${kind}`)}</label>
          </div>
        ))}
      </RadioGroup>
    </fieldset>
  );
};

const usePublish = (onPublished: () => void) => {
  const t = useTranslations("challenges.admin.form");
  const translate = useTranslateProblem();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const publish = async (values: ChallengeFormValues) => {
    const month = parseMonthValue(values.month);
    setBusy(true);
    setError(undefined);

    try {
      await publishChallenge({
        year: month?.year ?? 0,
        month: month?.month ?? 0,
        kind: values.kind,
        target: Number(values.target),
        minAltitudeMeters: needsAltitude(values.kind) ? Number(values.altitude) : null,
      });
      toast.success(t("published"));
      onPublished();
      await queryClient.invalidateQueries({ queryKey: ["admin", "challenges"] });
    } catch (failure) {
      setError(failure instanceof ApiError ? translate(failure.problem) : t("failed"));
    } finally {
      setBusy(false);
    }
  };

  return { publish, error, busy };
};

export const ChallengeForm = ({ initialMonth }: { initialMonth: string }) => {
  const t = useTranslations("challenges.admin.form");
  const title = useChallengeTitle();
  const empty: ChallengeFormValues = { month: initialMonth, kind: "Ascents", target: "5", altitude: "3000" };
  const [values, setValues] = useState(empty);
  const { publish, error, busy } = usePublish(() => setValues(empty));
  const month = parseMonthValue(values.month);
  const update = (patch: Partial<ChallengeFormValues>) => setValues((current) => ({ ...current, ...patch }));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void publish(values);
  };

  return (
    <form onSubmit={submit} noValidate className="flex max-w-xl flex-col gap-5">
      <FormField id="challenge-month" label={t("month")} help={t("monthHelp")}>
        {({ describedBy }) => (
          <Input id="challenge-month" type="month" dir="ltr" min={initialMonth} value={values.month} aria-describedby={describedBy} onChange={(event) => update({ month: event.target.value })} />
        )}
      </FormField>
      <KindField value={values.kind} onChange={(kind) => update({ kind })} />
      <FormField id="challenge-target" label={t("target")}>
        {({ describedBy }) => (
          <Input id="challenge-target" type="number" dir="ltr" min={challengeLimits.minTarget} max={challengeLimits.maxTarget} value={values.target} aria-describedby={describedBy} onChange={(event) => update({ target: event.target.value })} />
        )}
      </FormField>
      {needsAltitude(values.kind) ? (
        <FormField id="challenge-altitude" label={t("altitude")}>
          {({ describedBy }) => (
            <Input id="challenge-altitude" type="number" dir="ltr" min={challengeLimits.minAltitude} max={challengeLimits.maxAltitude} value={values.altitude} aria-describedby={describedBy} onChange={(event) => update({ altitude: event.target.value })} />
          )}
        </FormField>
      ) : null}
      {month ? (
        <p className="text-sm leading-relaxed text-start" aria-live="polite">
          {t("preview", {
            title: title({ ...month, kind: values.kind, target: Number(values.target) || 0, minAltitudeMeters: Number(values.altitude) || 0 }),
          })}
        </p>
      ) : null}
      {error ? <p role="alert" className="text-sm leading-relaxed text-destructive text-start">{error}</p> : null}
      <Button type="submit" className="self-start" disabled={busy} aria-busy={busy}>{t("submit")}</Button>
    </form>
  );
};
