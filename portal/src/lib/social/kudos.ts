import { apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";

export type KudoMode = "member" | "own" | "anonymous";

export interface KudoSummary {
  count: number;
  hasKudoed: boolean;
}

export const kudosListSize = 20;

export const kudosKey = (ascentId: string) => ["social", "kudos", ascentId] as const;

export const kudosListPath = (ascentId: string, page: number): string =>
  `${endpoints.social.kudos(ascentId)}?page=${page}&size=${kudosListSize}`;

export const sendKudo = (ascentId: string, give: boolean) =>
  apiFetch<void>(endpoints.social.kudos(ascentId), { method: give ? "PUT" : "DELETE" });

export const kudoModeFor = (
  ascentOwnerId: string,
  viewerId: string | undefined,
): KudoMode => {
  if (!viewerId) {
    return "anonymous";
  }

  return viewerId === ascentOwnerId ? "own" : "member";
};

export const toggled = (summary: KudoSummary): KudoSummary => ({
  count: summary.count + (summary.hasKudoed ? -1 : 1),
  hasKudoed: !summary.hasKudoed,
});
