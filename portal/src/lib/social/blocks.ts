import { ApiError, apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { hasCode } from "@/lib/api/problem";
import type { BlockResponse, BlockUserRequest, Relationship } from "@/types/api";

export type ProfileAction = "removeFollower" | "block" | "report";

export type ConfirmableProfileAction = Exclude<ProfileAction, "report">;

export const blocksKey = ["social", "blocks"] as const;

export const profileActionsFor = (relationship: Relationship): readonly ProfileAction[] =>
  relationship === "FollowsYou" ? ["removeFollower", "block", "report"] : ["block", "report"];

export const isAlreadyBlocked = (error: unknown): boolean =>
  error instanceof ApiError && hasCode(error.problem, "Block.AlreadyExists");

export const blockUser = (userId: string) =>
  apiFetch<BlockResponse>(endpoints.social.blocks, {
    method: "POST",
    body: JSON.stringify({ userId } satisfies BlockUserRequest),
  });

export const unblockUser = (userId: string) =>
  apiFetch<void>(endpoints.social.block(userId), { method: "DELETE" });

export const removeFollower = (userId: string) =>
  apiFetch<void>(endpoints.social.follower(userId), { method: "DELETE" });
