import { apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { toModerationDecisions, type ModerationDecision } from "@/lib/moderation/notifications";
import type { NotificationResponse } from "@/types/api";

export const unreadNotificationsKey = ["social", "notifications", "unread-count"] as const;

export type SocialNotificationType =
  | "FollowRequested"
  | "NewFollower"
  | "FollowAccepted"
  | "KudoReceived"
  | "CommentReceived"
  | "ClubJoinRequested"
  | "ClubInvitation"
  | "CompanionTagged";

export interface SocialNotification {
  kind: "social";
  id: string;
  type: SocialNotificationType;
  actorId: string;
  subjectId: string;
  createdAtUtc: string;
  readAtUtc: string | null;
  peakName?: string;
  ascentId?: string;
  clubName?: string;
  clubSlug?: string;
}

export interface ModerationEntry extends ModerationDecision {
  kind: "moderation";
  readAtUtc: string | null;
}

export type InboxEntry = SocialNotification | ModerationEntry;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const text = (payload: unknown, key: string): string | undefined =>
  isRecord(payload) && typeof payload[key] === "string" ? payload[key] : undefined;

const followTypes = new Set<string>(["FollowRequested", "NewFollower", "FollowAccepted"]);
const clubTypes = new Set<string>(["ClubJoinRequested", "ClubInvitation"]);

const socialFields = (notification: NotificationResponse): Partial<SocialNotification> | undefined => {
  const { type, payload } = notification;

  if (followTypes.has(type)) {
    return {};
  }

  if (type === "KudoReceived" || type === "CompanionTagged") {
    return text(payload, "peakName") ? { peakName: text(payload, "peakName"), ascentId: notification.subjectId } : undefined;
  }

  if (type === "CommentReceived") {
    return text(payload, "peakName") && text(payload, "ascentId")
      ? { peakName: text(payload, "peakName"), ascentId: text(payload, "ascentId") }
      : undefined;
  }

  return clubTypes.has(type) && text(payload, "clubName") && text(payload, "clubSlug")
    ? { clubName: text(payload, "clubName"), clubSlug: text(payload, "clubSlug") }
    : undefined;
};

const toSocial = (notification: NotificationResponse): SocialNotification[] => {
  const fields = notification.actorId ? socialFields(notification) : undefined;

  return fields && notification.actorId
    ? [{
        kind: "social",
        id: notification.id,
        type: notification.type as SocialNotificationType,
        actorId: notification.actorId,
        subjectId: notification.subjectId,
        createdAtUtc: notification.createdAtUtc,
        readAtUtc: notification.readAtUtc,
        ...fields,
      }]
    : [];
};

const toModeration = (notification: NotificationResponse): ModerationEntry[] =>
  toModerationDecisions([notification]).map((decision) => ({ ...decision, kind: "moderation", readAtUtc: notification.readAtUtc }));

export const toInboxEntries = (notifications: readonly NotificationResponse[]): InboxEntry[] =>
  notifications.flatMap((notification) => [...toModeration(notification), ...toSocial(notification)]);

export const socialNotificationHref = (entry: SocialNotification, actorSlug: string | undefined): string | undefined => {
  switch (entry.type) {
    case "FollowRequested":
      return "/dashboard/requests";
    case "NewFollower":
    case "FollowAccepted":
      return actorSlug ? `/climbers/${actorSlug}` : undefined;
    case "KudoReceived":
      return `/dashboard/ascents/${entry.ascentId}`;
    case "CompanionTagged":
      return `/ascents/${entry.ascentId}`;
    case "CommentReceived":
      return `/dashboard/ascents/${entry.ascentId}#comments`;
    case "ClubJoinRequested":
      return `/dashboard/clubs/${entry.clubSlug}/members`;
    default:
      return "/dashboard/clubs";
  }
};

export const isUnread = (entry: InboxEntry): boolean => entry.readAtUtc === null;

export const fetchUnreadCount = async (): Promise<number> =>
  (await apiFetch<{ count: number }>(endpoints.social.unreadNotifications)).count;

export const markNotificationRead = (notificationId: string) =>
  apiFetch<void>(endpoints.social.notificationRead(notificationId), { method: "POST" });

export const markNotificationsRead = (upTo: string) =>
  apiFetch<void>(endpoints.social.notificationsRead, { method: "POST", body: JSON.stringify({ upTo }) });
