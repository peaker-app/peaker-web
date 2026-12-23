"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm, type FieldErrors } from "react-hook-form";
import { FormField } from "@/components/forms/FormField";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { isRateLimited } from "@/lib/moderation/reports";
import {
  invalidNoticeFields,
  noticeLimits,
  noticeSchema,
  submitNotice,
  type NoticeField,
  type NoticeValues,
} from "@/lib/moderation/notices";
import { ReportReasonFieldset } from "./ReportReasonFieldset";

const emptyNotice = {
  name: "",
  email: "",
  contentUrl: "",
  reason: undefined,
  explanation: "",
  goodFaith: false,
} as unknown as NoticeValues;

const NoticeReceived = ({ reference }: { reference: string }) => {
  const t = useTranslations("moderation.notice.received");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => ref.current?.focus(), []);

  return (
    <div ref={ref} tabIndex={-1} role="status" className="outline-none">
      <Alert variant="info">
        <div className="flex flex-col gap-1">
          <AlertTitle>{t("title")}</AlertTitle>
          <AlertDescription>{t("body")}</AlertDescription>
          <AlertDescription>
            {t("reference")} <span dir="ltr" className="font-mono">{reference}</span>
          </AlertDescription>
        </div>
      </Alert>
    </div>
  );
};

const useNoticeForm = () => {
  const t = useTranslations("moderation.notice");
  const locale = useLocale();
  const toMessage = useProblemMessage();
  const [reference, setReference] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const form = useForm<NoticeValues>({ resolver: zodResolver(noticeSchema), mode: "onBlur", defaultValues: emptyNotice });

  const applyProblem = (error: unknown) => {
    const fields = invalidNoticeFields(error);

    fields.forEach((field) => form.setError(field, { message: "invalid" }));

    if (fields[0]) {
      form.setFocus(fields[0]);
      return;
    }

    setFormError(isRateLimited(error) ? t("rateLimited") : toMessage(error));
  };

  const submit = form.handleSubmit(async (values) => {
    setFormError(undefined);

    try {
      setReference((await submitNotice(values, locale)).reference);
    } catch (error) {
      applyProblem(error);
    }
  });

  return { form, submit, reference, formError };
};

const maxLengthOf = (field: NoticeField): number =>
  field in noticeLimits ? noticeLimits[field as keyof typeof noticeLimits] : 0;

const useFieldError = (errors: FieldErrors<NoticeValues>) => {
  const t = useTranslations("moderation.notice.errors");

  return (field: NoticeField): string | undefined => {
    const kind = errors[field]?.message;

    if (!kind) {
      return undefined;
    }

    const specific = `${field}.${kind}`;

    return t.has(specific) ? t(specific) : t(kind, { max: maxLengthOf(field) });
  };
};

const TextFields = ({ form, errorOf }: { form: ReturnType<typeof useNoticeForm>["form"]; errorOf: (field: NoticeField) => string | undefined }) => {
  const t = useTranslations("moderation.notice.fields");
  const inputs = [
    { field: "name", type: "text", autoComplete: "name", dir: "auto" },
    { field: "email", type: "email", autoComplete: "email", dir: "ltr" },
    { field: "contentUrl", type: "url", autoComplete: "off", dir: "ltr" },
  ] as const;

  return inputs.map(({ field, type, autoComplete, dir }) => (
    <FormField key={field} id={`notice-${field}`} label={t(field)} help={field === "contentUrl" ? t("contentUrlHelp") : undefined} error={errorOf(field)}>
      {({ describedBy, invalid }) => (
        <Input
          id={`notice-${field}`}
          type={type}
          autoComplete={autoComplete}
          dir={dir}
          maxLength={noticeLimits[field]}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          {...form.register(field)}
        />
      )}
    </FormField>
  ));
};

const GoodFaithField = ({ form, error }: { form: ReturnType<typeof useNoticeForm>["form"]; error: string | undefined }) => {
  const t = useTranslations("moderation.notice.fields");

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-start gap-3">
        <input
          id="notice-goodFaith"
          type="checkbox"
          className="mt-1 size-4"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "notice-goodFaith-error" : undefined}
          {...form.register("goodFaith")}
        />
        <label htmlFor="notice-goodFaith" className="text-sm leading-relaxed text-start">
          {t("goodFaith")}
        </label>
      </div>
      {error ? (
        <p id="notice-goodFaith-error" className="text-sm leading-relaxed text-destructive text-start">
          {error}
        </p>
      ) : null}
    </div>
  );
};

export const NoticeForm = () => {
  const t = useTranslations("moderation.notice");
  const { form, submit, reference, formError } = useNoticeForm();
  const errorOf = useFieldError(form.formState.errors);

  if (reference) {
    return <NoticeReceived reference={reference} />;
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      {formError ? (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      ) : null}
      <TextFields form={form} errorOf={errorOf} />
      <Controller
        control={form.control}
        name="reason"
        render={({ field }) => (
          <ReportReasonFieldset value={field.value} onChange={field.onChange} error={errorOf("reason")} />
        )}
      />
      <FormField id="notice-explanation" label={t("fields.explanation")} help={t("fields.explanationHelp", { max: noticeLimits.explanation })} error={errorOf("explanation")}>
        {({ describedBy, invalid }) => (
          <Textarea
            id="notice-explanation"
            dir="auto"
            rows={6}
            maxLength={noticeLimits.explanation}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            {...form.register("explanation")}
          />
        )}
      </FormField>
      <GoodFaithField form={form} error={errorOf("goodFaith")} />
      <Button type="submit" className="self-start" disabled={form.formState.isSubmitting} aria-busy={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? t("submitting") : t("submit")}
      </Button>
    </form>
  );
};
