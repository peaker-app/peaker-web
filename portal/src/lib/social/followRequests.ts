import { endpoints } from "@/lib/api/endpoints";

export type RequestsTab = "received" | "sent";

export type RequestAction = "accept" | "reject" | "cancel";

export const requestsTabs: readonly RequestsTab[] = ["received", "sent"];

export const followRequestsKey = ["social", "follow-requests"] as const;

export const pendingRequestsCountKey = [...followRequestsKey, "pending-count"] as const;

export const parseRequestsTab = (raw: string | string[] | undefined): RequestsTab =>
  (Array.isArray(raw) ? raw[0] : raw) === "sent" ? "sent" : "received";

export const requestsPathFor = (tab: RequestsTab): string =>
  tab === "sent" ? endpoints.social.sentFollowRequests : endpoints.social.followRequests;

export const requestsTabHref = (tab: RequestsTab): string =>
  tab === "sent" ? "/dashboard/requests?tab=sent" : "/dashboard/requests";

export const actionRequest = (
  action: RequestAction,
  userId: string,
): { path: string; method: "POST" | "DELETE" } => {
  if (action === "accept") {
    return { path: endpoints.social.acceptRequest(userId), method: "POST" };
  }

  if (action === "reject") {
    return { path: endpoints.social.rejectRequest(userId), method: "POST" };
  }

  return { path: endpoints.social.follow(userId), method: "DELETE" };
};

export const badgeCount = (count: number): string => (count > 9 ? "9+" : String(count));
