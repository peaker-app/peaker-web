import { apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { AscentVisibility, ProfileCardResponse } from "@/types/api";

export const maxCompanions = 10;

export const shownCompanions = (
  companionIds: readonly string[],
  cards: ReadonlyMap<string, ProfileCardResponse> | undefined,
): ProfileCardResponse[] =>
  companionIds.flatMap((id) => {
    const card = cards?.get(id);

    return card ? [card] : [];
  });

export const acceptsCompanions = (visibility: AscentVisibility): boolean => visibility !== "Private";

export const companionIdsToSend = (
  visibility: AscentVisibility,
  chosen: readonly ProfileCardResponse[],
  kept: readonly string[] = [],
): string[] =>
  acceptsCompanions(visibility)
    ? [...new Set([...chosen.map((card) => card.userId), ...kept])].slice(0, maxCompanions)
    : [];

export const sameCompanions = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((id) => b.includes(id));

export const companionIdsOnPage = (items: readonly { companionIds?: readonly string[] }[]): string[] => [
  ...new Set(items.flatMap((item) => item.companionIds ?? [])),
];

export const removeMyCompanionTag = (ascentId: string) =>
  apiFetch<void>(endpoints.ascents.myCompanionTag(ascentId), { method: "DELETE" });
