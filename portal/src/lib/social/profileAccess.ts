import type {
  ProfileCardResponse,
  PublicProfileResponse,
  Relationship,
  Visibility,
} from "@/types/api";

export type FollowButtonState = "follow" | "request" | "requested" | "following";

export const isFullProfile = (profile: PublicProfileResponse): boolean =>
  profile.stats !== null;

export const followButtonState = (
  relationship: Relationship,
  visibility: Visibility,
): FollowButtonState => {
  if (relationship === "Following") {
    return "following";
  }

  if (relationship === "Requested") {
    return "requested";
  }

  return visibility === "Private" ? "request" : "follow";
};

export const expectedRelationshipAfterFollow = (
  visibility: Visibility,
): Relationship => (visibility === "Private" ? "Requested" : "Following");

export const toProfileCard = (
  profile: PublicProfileResponse,
): ProfileCardResponse => ({
  userId: profile.userId,
  displayName: profile.displayName,
  slug: profile.slug,
  avatarUrl: profile.avatarUrl,
  visibility: profile.visibility,
});

export const cardsPath = (path: string, userIds: readonly string[]): string => {
  const search = new URLSearchParams();

  for (const userId of new Set(userIds)) {
    search.append("ids", userId);
  }

  return `${path}?${search.toString()}`;
};

export const cardsById = (
  cards: readonly ProfileCardResponse[],
): Map<string, ProfileCardResponse> =>
  new Map(cards.map((card) => [card.userId, card]));

export const slugHandle = (slug: string): string => `@${slug}`;
