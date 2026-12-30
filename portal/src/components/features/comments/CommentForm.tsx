"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { FormField } from "@/components/forms/FormField";
import { Alert, AlertDescription } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { commentFailureOf, maxCommentLength, type CommentFailure } from "@/lib/comments/comments";

export interface CommentFormProps {
  id: string;
  label: string;
  submitLabel: string;
  initialBody?: string;
  onSubmit: (body: string) => Promise<unknown>;
  onCancel?: () => void;
}

type FormProblem = { field?: CommentFailure; message?: string };

const localFailure = (body: string): CommentFailure | undefined => {
  if (body.trim().length === 0) {
    return "empty";
  }

  return body.trim().length > maxCommentLength ? "tooLong" : undefined;
};

const useCommentSubmit = ({ initialBody = "", onSubmit }: CommentFormProps) => {
  const toMessage = useProblemMessage();
  const [body, setBody] = useState(initialBody);
  const [problem, setProblem] = useState<FormProblem>({});
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const local = localFailure(body);
    setProblem(local ? { field: local } : {});

    if (local) {
      return;
    }

    setSubmitting(true);

    try {
      await onSubmit(body);
      setBody(initialBody === "" ? "" : body);
    } catch (error) {
      const failure = commentFailureOf(error);
      setProblem(failure ? { field: failure } : { message: toMessage(error) });
    } finally {
      setSubmitting(false);
    }
  };

  return { body, setBody, problem, submitting, submit };
};

export const CommentForm = (props: CommentFormProps) => {
  const t = useTranslations("comments.form");
  const common = useTranslations("common.confirm");
  const { body, setBody, problem, submitting, submit } = useCommentSubmit(props);
  const fieldError = problem.field && problem.field !== "rateLimited" ? t(`errors.${problem.field}`, { max: maxCommentLength }) : undefined;

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-3">
      <FormField
        id={props.id}
        label={props.label}
        help={t("counter", { count: body.length, max: maxCommentLength })}
        error={fieldError}
      >
        {({ describedBy, invalid }) => (
          <Textarea
            id={props.id}
            dir="auto"
            rows={3}
            maxLength={maxCommentLength}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
        )}
      </FormField>
      {problem.field === "rateLimited" ? (
        <Alert variant="warning" role="status">
          <AlertDescription>{t("errors.rateLimited")}</AlertDescription>
        </Alert>
      ) : null}
      {problem.message ? (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{problem.message}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={submitting} aria-busy={submitting}>
          {submitting ? t("sending") : props.submitLabel}
        </Button>
        {props.onCancel ? (
          <Button type="button" size="sm" variant="ghost" onClick={props.onCancel}>
            {common("cancel")}
          </Button>
        ) : null}
      </div>
    </form>
  );
};
