import { ApiError, apiFetch, buildQuery } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { hasCode } from "@/lib/api/problem";
import type {
  ClubCardResponse,
  ClubDetailResponse,
  ClubJoinPolicy,
  ClubRequestBody,
  ClubRole,
  ClubVisibility,
  JoinClubResponse,
} from "@/types/api";

export const clubNameMinLength = 3;
export const clubNameMaxLength = 60;
export const clubSlugMaxLength = 80;
export const clubDescriptionMaxLength = 500;
export const clubSearchPageSize = 20;
export const clubMembersPageSize = 20;
export const clubPeaksPageSize = 24;
export const clubPeakMembersPageSize = 50;
export const clubActivityPageSize = 20;

export const clubKey = (slug: string) => ["social", "club", slug] as const;
export const myClubsKey = ["social", "clubs", "mine"] as const;
export const clubInvitationsKey = ["social", "club-invitations"] as const;
export const clubMembersKey = (clubId: string) => ["social", "club-members", clubId] as const;
export const clubRequestsKey = (clubId: string) => ["social", "club-requests", clubId] as const;
export const clubPeaksKey = (clubId: string, page: number) => ["social", "club-peaks", clubId, page] as const;
export const clubPeakMembersKey = (clubId: string, peakId: string) => ["social", "club-peak-members", clubId, peakId] as const;
export const clubActivityKey = (clubId: string) => ["social", "club-activity", clubId] as const;

export interface ClubDraft {
  name: string;
  slug: string;
  description: string;
  visibility: ClubVisibility;
  joinPolicy: ClubJoinPolicy;
}

export type ClubField = "name" | "slug" | "description" | "joinPolicy";

const fieldOfCode: [string, ClubField][] = [
  ["Club.NameInvalid", "name"],
  ["Club.NameTaken", "name"],
  ["Club.SlugInvalid", "slug"],
  ["Club.SlugTaken", "slug"],
  ["Club.DescriptionTooLong", "description"],
  ["Club.PrivateRequiresRequest", "joinPolicy"],
];

export const clubFieldOf = (error: unknown): ClubField | undefined =>
  error instanceof ApiError ? fieldOfCode.find(([code]) => hasCode(error.problem, code))?.[1] : undefined;

export const clubSlugPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const draftFromClub = (club: ClubDetailResponse): ClubDraft => ({
  name: club.name,
  slug: club.slug,
  description: club.description ?? "",
  visibility: club.visibility,
  joinPolicy: club.joinPolicy,
});

export const emptyClubDraft: ClubDraft = {
  name: "",
  slug: "",
  description: "",
  visibility: "Public",
  joinPolicy: "Open",
};

export const withVisibility = (draft: ClubDraft, visibility: ClubVisibility): ClubDraft => ({
  ...draft,
  visibility,
  joinPolicy: visibility === "Private" ? "Request" : draft.joinPolicy,
});

export const toClubBody = (draft: ClubDraft): ClubRequestBody => ({
  name: draft.name.trim(),
  slug: draft.slug.trim() === "" ? null : draft.slug.trim(),
  description: draft.description.trim() === "" ? null : draft.description.trim(),
  visibility: draft.visibility,
  joinPolicy: draft.joinPolicy,
});

export const clubSearchPath = (term: string, page: number): string =>
  `${endpoints.social.clubSearch}${buildQuery({ q: term || undefined, page, size: clubSearchPageSize })}`;

export const clubMembersPath = (clubId: string, page: number): string =>
  `${endpoints.social.clubMembers(clubId)}${buildQuery({ page, size: clubMembersPageSize })}`;

export const clubPeaksPath = (clubId: string, page: number): string =>
  `${endpoints.social.clubPeaks(clubId)}${buildQuery({ page, size: clubPeaksPageSize })}`;

export const clubPeakMembersPath = (clubId: string, peakId: string, page: number): string =>
  `${endpoints.social.clubPeakMembers(clubId, peakId)}${buildQuery({ page, size: clubPeakMembersPageSize })}`;

export const clubActivityPath = (clubId: string, cursor?: string | null): string =>
  `${endpoints.social.clubActivity(clubId)}${buildQuery({ size: clubActivityPageSize, cursor: cursor ?? undefined })}`;

export const unnamedClimbers = (memberCount: number, named: number): number => Math.max(memberCount - named, 0);

export const canManage = (role: ClubRole | null | undefined): boolean => role === "Owner" || role === "Admin";

export const isJoinRefused = (error: unknown): boolean =>
  error instanceof ApiError && hasCode(error.problem, "Club.JoinNotAllowed");

export const createClub = (draft: ClubDraft) =>
  apiFetch<ClubDetailResponse>(endpoints.social.clubs, { method: "POST", body: JSON.stringify(toClubBody(draft)) });

export const updateClub = (clubId: string, draft: ClubDraft) =>
  apiFetch<void>(endpoints.social.club(clubId), { method: "PUT", body: JSON.stringify(toClubBody(draft)) });

export const deleteClub = (clubId: string) => apiFetch<void>(endpoints.social.club(clubId), { method: "DELETE" });

export const joinClub = (clubId: string) =>
  apiFetch<JoinClubResponse>(endpoints.social.clubMembers(clubId), { method: "POST" });

export const leaveClub = (clubId: string) =>
  apiFetch<void>(endpoints.social.myClubMembership(clubId), { method: "DELETE" });

export const removeClubMember = (clubId: string, userId: string) =>
  apiFetch<void>(endpoints.social.clubMember(clubId, userId), { method: "DELETE" });

export const changeClubRole = (clubId: string, userId: string, role: Exclude<ClubRole, "Owner">) =>
  apiFetch<void>(endpoints.social.clubMemberRole(clubId, userId), { method: "PUT", body: JSON.stringify({ role }) });

export const transferClub = (clubId: string, userId: string) =>
  apiFetch<void>(endpoints.social.clubTransfer(clubId), { method: "POST", body: JSON.stringify({ userId }) });

export const decideClubRequest = (clubId: string, userId: string, decision: "accept" | "reject") =>
  apiFetch<void>(endpoints.social.clubRequest(clubId, userId, decision), { method: "POST" });

export const inviteToClub = (clubId: string, userId: string) =>
  apiFetch<void>(endpoints.social.clubInvitations(clubId), { method: "POST", body: JSON.stringify({ userId }) });

export const decideClubInvitation = (clubId: string, decision: "accept" | "decline") =>
  apiFetch<void>(endpoints.social.clubInvitation(clubId, decision), { method: "POST" });

export const clubHref = (club: Pick<ClubCardResponse, "slug">): string => `/clubs/${club.slug}`;

export interface ClubSearchQuery {
  q: string;
  page: number;
}

export const clubSearchHref = ({ q, page }: ClubSearchQuery): string => {
  const search = new URLSearchParams();

  if (q) {
    search.set("q", q);
  }

  if (page > 1) {
    search.set("page", String(page));
  }

  const query = search.toString();

  return query ? `/clubs?${query}` : "/clubs";
};
