import "server-only";
import { endpoints } from "@/lib/api/endpoints";
import { serverFetch } from "@/lib/api/server";
import type {
  FollowListItemResponse,
  PagedResponse,
  ProfileCardResponse,
} from "@/types/api";
import { isNotFound } from "./climberProfile";
import { cardsById, cardsPath } from "./profileAccess";

export type FollowListTab = "followers" | "following";

export const followListPageSize = 20;

export const parsePage = (raw: string | string[] | undefined): number => {
  const value = Number.parseInt(Array.isArray(raw) ? (raw[0] ?? "") : (raw ?? ""), 10);

  return Number.isFinite(value) && value > 1 ? value : 1;
};

export const loadFollowList = async (
  tab: FollowListTab,
  userId: string,
  page: number,
): Promise<PagedResponse<FollowListItemResponse> | undefined> => {
  const path =
    tab === "followers"
      ? endpoints.social.followers(userId)
      : endpoints.social.following(userId);

  try {
    return await serverFetch<PagedResponse<FollowListItemResponse>>(
      `${path}?page=${page}&size=${followListPageSize}`,
      { authenticated: true },
    );
  } catch (error) {
    if (isNotFound(error)) {
      return undefined;
    }

    throw error;
  }
};

export const loadCards = async (
  userIds: readonly string[],
): Promise<Map<string, ProfileCardResponse> | undefined> => {
  if (userIds.length === 0) {
    return new Map();
  }

  try {
    const cards = await serverFetch<ProfileCardResponse[]>(
      cardsPath(endpoints.profiles.cards, userIds),
      { authenticated: true },
    );

    return cardsById(cards);
  } catch {
    return undefined;
  }
};
