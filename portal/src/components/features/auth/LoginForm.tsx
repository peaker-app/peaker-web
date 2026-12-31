"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useFieldMessage } from "@/hooks/useFieldMessage";
import { useFreshNavigation } from "@/hooks/useFreshNavigation";
import { Link } from "@/i18n/navigation";
import { readProblem } from "@/lib/api/client";
import { resolveNextPath } from "@/lib/auth/nextPath";
import { FormField } from "@/components/forms/FormField";
import { useEmailConfirmation } from "@/stores/emailConfirmation";
import { PasswordField } from "./PasswordField";

const unauthorizedStatus = 401;
const rateLimitStatus = 429;
const rateLimitCooldownMs = 60_000;

const schema = z.object({
  identifier: z.string().min(1, { error: "field.required" }),
  password: z.string().min(1, { error: "field.required" }),
});

type LoginValues = z.infer<typeof schema>;

const requestLogin = (values: LoginValues) =>
  fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values),
  });

export interface LoginFormProps {
  next?: string;
}

export const LoginForm = ({ next }: LoginFormProps) => {
  const t = useTranslations("auth.login");
  const fields = useTranslations("auth.fields");
  const errors = useTranslations("errors");
  const fieldError = useFieldMessage();
  const locale = useLocale();
  const navigateFresh = useFreshNavigation();
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [throttled, setThrottled] = useState(false);
  const clearUnconfirmed = useEmailConfirmation((state) => state.clear);

  const form = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { identifier: "", password: "" },
  });

  const rejectGenerically = () => {
    setFormError(t("failed"));
    form.setValue("password", "");
    form.setFocus("identifier");
  };

  const submit = form.handleSubmit(async (values) => {
    setFormError(undefined);

    const response = await requestLogin(values).catch(() => undefined);

    if (!response) {
      setFormError(errors("unknown"));
      return;
    }

    if (response.ok) {
      clearUnconfirmed();
      navigateFresh(resolveNextPath(next, locale));
      return;
    }

    if (response.status === unauthorizedStatus) {
      rejectGenerically();
      return;
    }

    if (response.status === rateLimitStatus) {
      setFormError(t("rateLimited"));
      setThrottled(true);
      setTimeout(() => setThrottled(false), rateLimitCooldownMs);
      return;
    }

    const problem = await readProblem(response);
    setFormError(errors(`status.${problem.status}`));
  });

  const busy = form.formState.isSubmitting || throttled;

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      {formError ? (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      ) : null}

      <FormField
        id="identifier"
        label={fields("identifier")}
        error={fieldError(form.formState.errors.identifier?.message)}
      >
        {({ describedBy, invalid }) => (
          <Input
            id="identifier"
            autoComplete="username"
            dir="ltr"
            aria-invalid={invalid}
            aria-describedby={describedBy}
            {...form.register("identifier")}
          />
        )}
      </FormField>

      <FormField
        id="password"
        label={fields("password")}
        error={fieldError(form.formState.errors.password?.message)}
      >
        {({ describedBy, invalid }) => (
          <PasswordField
            id="password"
            autoComplete="current-password"
            aria-invalid={invalid}
            aria-describedby={describedBy}
            {...form.register("password")}
          />
        )}
      </FormField>

      <Button type="submit" disabled={busy} aria-busy={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? t("submitting") : t("submit")}
      </Button>

      <p className="text-sm leading-relaxed text-muted-foreground text-start">
        <Link
          href="/forgot-password"
          className="font-medium text-foreground underline"
        >
          {t("forgotPassword")}
        </Link>
      </p>

      <p className="text-sm leading-relaxed text-muted-foreground text-start">
        {t("noAccount")}{" "}
        <Link href="/register" className="font-medium text-foreground underline">
          {t("signUp")}
        </Link>
      </p>
    </form>
  );
};
