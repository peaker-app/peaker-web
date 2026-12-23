import { buildQuery } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import {
  reportReasonValues,
  type ModerationDecisionPayload,
  type NotificationResponse,
} from "@/types/api";

export const notificationsPageSize = 20;

export const notificationsQueryKey = ["social", "notifications"] as const;

export const moderationDecisionType = "ModerationDecision";

export interface ModerationDecision {
  id: string;
  createdAtUtc: string;
  decision: ModerationDecisionPayload;
}

export const notificationsPath = (cursor?: string | null): string =>
  `${endpoints.social.notifications}${buildQuery({
    size: notificationsPageSize,
    cursor: cursor ?? undefined,
  })}`;

const targetTypes = new Set(["Ascent", "Photo", "Profile", "Comment", "Club"]);
const actions = new Set(["Hide", "Restore"]);
const origins = new Set(["OwnInitiative", "UserReport", "ExternalNotice"]);
const reasons = new Set<string>(reportReasonValues);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isDecisionPayload = (value: unknown): value is ModerationDecisionPayload =>
  isRecord(value) &&
  targetTypes.has(String(value.targetType)) &&
  typeof value.targetId === "string" &&
  actions.has(String(value.action)) &&
  reasons.has(String(value.reason)) &&
  typeof value.statement === "string" &&
  origins.has(String(value.origin)) &&
  typeof value.decidedAtUtc === "string";

export const toModerationDecisions = (
  notifications: readonly NotificationResponse[],
): ModerationDecision[] =>
  notifications.flatMap((notification) =>
    notification.type === moderationDecisionType && isDecisionPayload(notification.payload)
      ? [{ id: notification.id, createdAtUtc: notification.createdAtUtc, decision: notification.payload }]
      : [],
  );

export const decisionTargetHref = (decision: ModerationDecisionPayload): string | undefined => {
  if (decision.targetType === "Profile") {
    return "/dashboard/settings/profile";
  }

  if (decision.targetType === "Club") {
    return "/dashboard/clubs";
  }

  if (decision.targetType === "Comment") {
    return decision.ascentId ? `/ascents/${decision.ascentId}#comments` : undefined;
  }

  const ascentId = decision.targetType === "Ascent" ? decision.targetId : decision.ascentId;

  return ascentId ? `/dashboard/ascents/${ascentId}` : undefined;
};
