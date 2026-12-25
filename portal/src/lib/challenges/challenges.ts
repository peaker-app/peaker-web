import { apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { ChallengeInfo, ChallengeKind, ChallengeResponse, PublishChallengeRequest } from "@/types/api";

export const challengeKinds: readonly ChallengeKind[] = ["Ascents", "DistinctPeaks", "PeaksAboveAltitude", "NewPeaks"];

export const challengeLimits = { minTarget: 1, maxTarget: 100, minAltitude: 500, maxAltitude: 8849 } as const;

export const challengesQueryKey = ["social", "challenges"] as const;

export const needsAltitude = (kind: ChallengeKind): boolean => kind === "PeaksAboveAltitude";

export const challengeMonth = (challenge: Pick<ChallengeInfo, "year" | "month">): Date =>
  new Date(Date.UTC(challenge.year, challenge.month - 1, 1));

export const monthValue = (date: Date): string =>
  `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;

export const parseMonthValue = (value: string): { year: number; month: number } | undefined => {
  const match = /^(\d{4})-(\d{2})$/.exec(value);

  if (!match) {
    return undefined;
  }

  const month = Number(match[2]);

  return month >= 1 && month <= 12 ? { year: Number(match[1]), month } : undefined;
};

export const isCurrentMonth = (challenge: Pick<ChallengeInfo, "year" | "month">, today: Date): boolean =>
  challenge.year === today.getUTCFullYear() && challenge.month === today.getUTCMonth() + 1;

export const hasStarted = (challenge: Pick<ChallengeInfo, "startsOn">, today: Date): boolean =>
  challenge.startsOn <= today.toISOString().slice(0, 10);

export const splitByMonth = (items: readonly ChallengeResponse[], today: Date) => ({
  current: items.filter((item) => isCurrentMonth(item.challenge, today)),
  upcoming: items.filter((item) => !isCurrentMonth(item.challenge, today)),
});

export const joinChallenge = (challengeId: string) =>
  apiFetch<void>(endpoints.social.challengeParticipants(challengeId), { method: "POST" });

export const leaveChallenge = (challengeId: string) =>
  apiFetch<void>(endpoints.social.myChallengeParticipation(challengeId), { method: "DELETE" });

export const publishChallenge = (request: PublishChallengeRequest) =>
  apiFetch<string>(endpoints.social.adminChallenges, { method: "POST", body: JSON.stringify(request) });

export const amendChallenge = (challengeId: string, target: number, minAltitudeMeters: number | null) =>
  apiFetch<void>(endpoints.social.adminChallenge(challengeId), {
    method: "PUT",
    body: JSON.stringify({ target, minAltitudeMeters }),
  });

export const withdrawChallenge = (challengeId: string) =>
  apiFetch<void>(endpoints.social.adminChallenge(challengeId), { method: "DELETE" });
