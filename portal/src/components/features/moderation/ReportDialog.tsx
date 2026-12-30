"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { FormField } from "@/components/forms/FormField";
import { Alert, AlertDescription } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Textarea } from "@/components/ui/Textarea";
import { maxReportDetailsLength, type ReportTarget } from "@/lib/moderation/reports";
import type { ReportReason } from "@/types/api";
import { ReportReasonFieldset } from "./ReportReasonFieldset";
import { useReportSubmission, type ReportFeedback } from "./useReportSubmission";

export interface ReportDialogProps {
  target: ReportTarget;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const FeedbackAlert = ({ feedback }: { feedback: ReportFeedback }) => {
  const t = useTranslations("moderation.report");

  if (feedback.kind === "failed") {
    return (
      <Alert variant="destructive" role="alert">
        <AlertDescription>{feedback.message}</AlertDescription>
      </Alert>
    );
  }

  return (
    <Alert variant={feedback.kind === "rateLimited" ? "warning" : "info"} role="status">
      <AlertDescription>{t(feedback.kind)}</AlertDescription>
    </Alert>
  );
};

const ReportForm = ({ target, onDone }: { target: ReportTarget; onDone: () => void }) => {
  const t = useTranslations("moderation.report");
  const common = useTranslations("common.confirm");
  const [reason, setReason] = useState<ReportReason | undefined>(undefined);
  const [details, setDetails] = useState("");
  const [reasonMissing, setReasonMissing] = useState(false);
  const { submit, submitting, feedback } = useReportSubmission(target, onDone);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setReasonMissing(reason === undefined);

    if (reason !== undefined) {
      void submit(reason, details);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <ReportReasonFieldset
        value={reason}
        onChange={(next) => {
          setReason(next);
          setReasonMissing(false);
        }}
        error={reasonMissing ? t("reasonRequired") : undefined}
      />
      <FormField
        id="report-details"
        label={t("detailsLabel")}
        help={t("detailsHelp", { max: maxReportDetailsLength, count: details.length })}
      >
        {({ describedBy }) => (
          <Textarea
            id="report-details"
            dir="auto"
            rows={4}
            maxLength={maxReportDetailsLength}
            aria-describedby={describedBy}
            value={details}
            onChange={(event) => setDetails(event.target.value)}
          />
        )}
      </FormField>
      {feedback ? <FeedbackAlert feedback={feedback} /> : null}
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {feedback?.kind === "alreadyFiled" ? t("close") : common("cancel")}
          </Button>
        </DialogClose>
        <Button type="submit" disabled={submitting || feedback?.kind === "alreadyFiled"} aria-busy={submitting}>
          {submitting ? t("submitting") : t("submit")}
        </Button>
      </DialogFooter>
    </form>
  );
};

export const ReportDialog = ({ target, open, onOpenChange }: ReportDialogProps) => {
  const t = useTranslations("moderation.report");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg leading-relaxed font-semibold">
            {t(`title.${target.type}`)}
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
            {t("description")}
          </DialogDescription>
        </DialogHeader>
        {open ? <ReportForm target={target} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
};
