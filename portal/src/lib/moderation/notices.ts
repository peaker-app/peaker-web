import { z } from "zod";
import { ApiError, apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { isValidEmail } from "@/lib/auth/validation";
import {
  reportReasonValues,
  type NoticeReceivedResponse,
  type SubmitNoticeRequest,
} from "@/types/api";

export const noticeLimits = {
  name: 120,
  email: 320,
  contentUrl: 500,
  explanation: 2000,
} as const;

export const noticeFields = [
  "name",
  "email",
  "contentUrl",
  "reason",
  "explanation",
  "goodFaith",
] as const;

export type NoticeField = (typeof noticeFields)[number];

const isWebAddress = (value: string): boolean => {
  try {
    const { protocol } = new URL(value.trim());

    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
};

export const noticeSchema = z.object({
  name: z.string().trim().min(1, { error: "required" }).max(noticeLimits.name, { error: "tooLong" }),
  email: z
    .string()
    .trim()
    .min(1, { error: "required" })
    .max(noticeLimits.email, { error: "tooLong" })
    .refine(isValidEmail, { error: "invalid" }),
  contentUrl: z
    .string()
    .trim()
    .min(1, { error: "required" })
    .max(noticeLimits.contentUrl, { error: "tooLong" })
    .refine(isWebAddress, { error: "invalid" }),
  reason: z.enum(reportReasonValues, { error: "required" }),
  explanation: z
    .string()
    .trim()
    .min(1, { error: "required" })
    .max(noticeLimits.explanation, { error: "tooLong" }),
  goodFaith: z.literal(true, { error: "required" }),
});

export type NoticeValues = z.infer<typeof noticeSchema>;

export const toNoticeRequest = (values: NoticeValues, locale: string): SubmitNoticeRequest => ({
  name: values.name.trim(),
  email: values.email.trim(),
  contentUrl: values.contentUrl.trim(),
  reason: values.reason,
  explanation: values.explanation.trim(),
  goodFaith: values.goodFaith,
  locale,
});

export const invalidNoticeFields = (error: unknown): NoticeField[] => {
  if (!(error instanceof ApiError) || error.problem.status !== 400) {
    return [];
  }

  const keys = Object.keys(error.problem.errors ?? {}).map((key) => key.toLowerCase());

  return noticeFields.filter((field) => keys.includes(field.toLowerCase()));
};

export const submitNotice = (values: NoticeValues, locale: string) =>
  apiFetch<NoticeReceivedResponse>(endpoints.social.notices, {
    method: "POST",
    body: JSON.stringify(toNoticeRequest(values, locale)),
  });
