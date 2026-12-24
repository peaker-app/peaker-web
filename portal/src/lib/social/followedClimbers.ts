import { buildQuery } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";

export const followedClimbersPageSize = 20;
export const followedClimbersAvatars = 5;

export const followedClimbersKey = (peakId: string) => ["social", "followed-climbers", peakId] as const;

export const followedClimbersPath = (peakId: string, page: number): string =>
  `${endpoints.social.followedClimbers(peakId)}${buildQuery({ page, size: followedClimbersPageSize })}`;
