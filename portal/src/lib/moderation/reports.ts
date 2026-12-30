import { ApiError, apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { hasCode } from "@/lib/api/problem";
import type {
  FileReportRequest,
  ModerationTargetType,
  ReportFiledResponse,
  ReportReason,
} from "@/types/api";

export const maxReportDetailsLength = 1000;

export interface ReportTarget {
  type: ModerationTargetType;
  id: string;
  ascentId?: string;
}

export type ReportOutcome = "filed" | "alreadyFiled" | "rateLimited";

const rateLimitStatus = 429;

export const isAlreadyFiled = (error: unknown): boolean =>
  error instanceof ApiError && hasCode(error.problem, "Report.AlreadyFiled");

export const isRateLimited = (error: unknown): boolean =>
  error instanceof ApiError && error.problem.status === rateLimitStatus;

export const toReportRequest = (
  target: ReportTarget,
  reason: ReportReason,
  details: string,
): FileReportRequest => ({
  targetType: target.type,
  targetId: target.id,
  ascentId: target.ascentId ?? null,
  reason,
  details: details.trim() === "" ? null : details.trim(),
});

export const fileReport = async (
  target: ReportTarget,
  reason: ReportReason,
  details: string,
): Promise<ReportOutcome> => {
  try {
    await apiFetch<ReportFiledResponse>(endpoints.social.reports, {
      method: "POST",
      body: JSON.stringify(toReportRequest(target, reason, details)),
    });

    return "filed";
  } catch (error) {
    if (isAlreadyFiled(error)) {
      return "alreadyFiled";
    }

    if (isRateLimited(error)) {
      return "rateLimited";
    }

    throw error;
  }
};
