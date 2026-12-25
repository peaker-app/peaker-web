import { endpoints } from "@/lib/api/endpoints";
import { cardsPath } from "@/lib/social/profileAccess";
import type { ProfileCardResponse } from "@/types/api";

export const maxCardIds = 100;

export type CardFetcher = <T>(path: string) => Promise<T>;

export const cardIdChunks = (userIds: readonly string[]): string[][] => {
  const unique = [...new Set(userIds)];

  return Array.from({ length: Math.ceil(unique.length / maxCardIds) }, (_, index) =>
    unique.slice(index * maxCardIds, (index + 1) * maxCardIds),
  );
};

export const fetchProfileCards = async (
  fetchJson: CardFetcher,
  userIds: readonly string[],
): Promise<ProfileCardResponse[]> =>
  (
    await Promise.all(
      cardIdChunks(userIds).map((chunk) => fetchJson<ProfileCardResponse[]>(cardsPath(endpoints.profiles.cards, chunk))),
    )
  ).flat();
