"use client";

import { useTranslations } from "next-intl";
import { useId, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { FormField } from "@/components/forms/FormField";
import { Alert, AlertDescription } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/RadioGroup";
import { Textarea } from "@/components/ui/Textarea";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { useRouter } from "@/i18n/navigation";
import {
  clubDescriptionMaxLength,
  clubFieldOf,
  clubNameMaxLength,
  clubSlugMaxLength,
  createClub,
  draftFromClub,
  emptyClubDraft,
  updateClub,
  withVisibility,
  type ClubDraft,
  type ClubField,
} from "@/lib/clubs/clubs";
import type { ClubDetailResponse, ClubJoinPolicy, ClubVisibility } from "@/types/api";

export interface ClubFormProps {
  club?: ClubDetailResponse;
}

type Problem = { field?: ClubField; message: string } | undefined;

const saveExisting = async (club: ClubDetailResponse, draft: ClubDraft): Promise<string> => {
  await updateClub(club.id, draft);

  return draft.slug.trim() || club.slug;
};

const useClubSubmit = (club: ClubDetailResponse | undefined) => {
  const t = useTranslations("clubs.form");
  const router = useRouter();
  const toMessage = useProblemMessage();
  const [problem, setProblem] = useState<Problem>(undefined);
  const [saving, setSaving] = useState(false);

  const submit = async (draft: ClubDraft) => {
    setSaving(true);
    setProblem(undefined);

    try {
      const slug = club ? await saveExisting(club, draft) : (await createClub(draft)).slug;
      toast.success(t(club ? "saved" : "created"));
      router.push(`/clubs/${slug}`);
      router.refresh();
    } catch (error) {
      setProblem({ field: clubFieldOf(error), message: toMessage(error) });
    } finally {
      setSaving(false);
    }
  };

  return { submit, problem, saving };
};

const ChoiceGroup = <T extends string>({
  legend,
  value,
  options,
  onChange,
  hint,
  disabled,
}: {
  legend: string;
  value: T;
  options: readonly { value: T; label: string; disabled?: boolean }[];
  onChange: (value: T) => void;
  hint?: string;
  disabled?: boolean;
}) => {
  const groupId = useId();

  return (
    <fieldset className="flex flex-col gap-2" disabled={disabled}>
      <legend className="mb-1 text-sm leading-relaxed font-medium text-start">{legend}</legend>
      <RadioGroup value={value} onValueChange={(next) => onChange(next as T)}>
        {options.map((option) => (
          <div key={option.value} className="flex items-center gap-3">
            <RadioGroupItem value={option.value} id={`${groupId}-${option.value}`} disabled={option.disabled} />
            <label htmlFor={`${groupId}-${option.value}`} className="text-sm text-start">{option.label}</label>
          </div>
        ))}
      </RadioGroup>
      {hint ? <p className="text-sm leading-relaxed text-muted-foreground text-start">{hint}</p> : null}
    </fieldset>
  );
};

export const ClubForm = ({ club }: ClubFormProps) => {
  const t = useTranslations("clubs.form");
  const [draft, setDraft] = useState<ClubDraft>(club ? draftFromClub(club) : emptyClubDraft);
  const { submit, problem, saving } = useClubSubmit(club);
  const errorFor = (field: ClubField) => (problem?.field === field ? problem.message : undefined);
  const set = (change: Partial<ClubDraft>) => setDraft((current) => ({ ...current, ...change }));

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submit(draft);
  };

  return (
    <form onSubmit={onSubmit} noValidate className="flex max-w-xl flex-col gap-5">
      {problem && !problem.field ? (
        <Alert variant="destructive" role="alert"><AlertDescription>{problem.message}</AlertDescription></Alert>
      ) : null}
      <FormField id="club-name" label={t("name")} help={t("nameHelp", { max: clubNameMaxLength })} error={errorFor("name")}>
        {({ describedBy, invalid }) => (
          <Input id="club-name" dir="auto" maxLength={clubNameMaxLength} aria-invalid={invalid} aria-describedby={describedBy}
            value={draft.name} onChange={(event) => set({ name: event.target.value })} />
        )}
      </FormField>
      <FormField id="club-slug" label={t("slug")} help={t(club ? "slugEditHelp" : "slugHelp", { slug: draft.slug || "…" })} error={errorFor("slug")}>
        {({ describedBy, invalid }) => (
          <Input id="club-slug" dir="ltr" maxLength={clubSlugMaxLength} aria-invalid={invalid} aria-describedby={describedBy}
            value={draft.slug} onChange={(event) => set({ slug: event.target.value.toLowerCase() })} />
        )}
      </FormField>
      <FormField id="club-description" label={t("description")} help={t("descriptionHelp", { count: draft.description.length, max: clubDescriptionMaxLength })} error={errorFor("description")}>
        {({ describedBy, invalid }) => (
          <Textarea id="club-description" dir="auto" rows={4} maxLength={clubDescriptionMaxLength} aria-invalid={invalid} aria-describedby={describedBy}
            value={draft.description} onChange={(event) => set({ description: event.target.value })} />
        )}
      </FormField>
      <ChoiceGroup<ClubVisibility>
        legend={t("visibility")}
        value={draft.visibility}
        options={[{ value: "Public", label: t("visibilityPublic") }, { value: "Private", label: t("visibilityPrivate") }]}
        onChange={(visibility) => setDraft((current) => withVisibility(current, visibility))}
      />
      <ChoiceGroup<ClubJoinPolicy>
        legend={t("joinPolicy")}
        value={draft.joinPolicy}
        options={[
          { value: "Open", label: t("joinOpen"), disabled: draft.visibility === "Private" },
          { value: "Request", label: t("joinRequest") },
        ]}
        onChange={(joinPolicy) => set({ joinPolicy })}
        hint={draft.visibility === "Private" ? t("privateRequiresRequest") : errorFor("joinPolicy")}
      />
      <Button type="submit" className="self-start" disabled={saving} aria-busy={saving}>
        {saving ? t("saving") : t(club ? "submitEdit" : "submitCreate")}
      </Button>
    </form>
  );
};
