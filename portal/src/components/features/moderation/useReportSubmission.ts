"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { fileReport, type ReportTarget } from "@/lib/moderation/reports";
import type { ReportReason } from "@/types/api";

export type ReportFeedback =
  | { kind: "alreadyFiled" }
  | { kind: "rateLimited" }
  | { kind: "failed"; message: string };

export const useReportSubmission = (target: ReportTarget, onFiled: () => void) => {
  const t = useTranslations("moderation.report");
  const toMessage = useProblemMessage();
  const [feedback, setFeedback] = useState<ReportFeedback | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (reason: ReportReason, details: string) => {
    setSubmitting(true);
    setFeedback(undefined);

    try {
      const outcome = await fileReport(target, reason, details);

      if (outcome === "filed") {
        toast.success(t("done"));
        onFiled();
        return;
      }

      setFeedback({ kind: outcome });
    } catch (error) {
      setFeedback({ kind: "failed", message: toMessage(error) });
    } finally {
      setSubmitting(false);
    }
  };

  return { submit, submitting, feedback, reset: () => setFeedback(undefined) };
};
