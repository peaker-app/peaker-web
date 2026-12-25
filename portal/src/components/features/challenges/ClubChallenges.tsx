"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { useChallengeTitle } from "@/lib/challenges/useChallengeTitle";
import type { ChallengeResponse, ClubChallengeResponse } from "@/types/api";
import { ChallengeActions } from "./ChallengeActions";
import { ClubChallengeMembers } from "./ClubChallengeMembers";
import { useChallenges } from "./ChallengesPage";

export interface ClubChallengesProps {
  clubId: string;
  canJoin: boolean;
}

const ClubChallengeItem = ({ clubId, item, mine, canJoin }: { clubId: string; item: ClubChallengeResponse; mine: ChallengeResponse | undefined; canJoin: boolean }) => {
  const t = useTranslations("challenges.club");
  const title = useChallengeTitle();
  const [open, setOpen] = useState(false);

  return (
    <li className="flex flex-col gap-3 rounded-md border border-border bg-card p-4">
      <div className="flex flex-col gap-1">
        <h3 className="font-medium text-start">{title(item.challenge)}</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">{t("counts", { members: item.members, completed: item.completed })}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" aria-expanded={open} onClick={() => setOpen((current) => !current)}>
          {open ? t("hideMembers") : t("showMembers")}
        </Button>
        {canJoin && mine ? <ChallengeActions challengeId={item.challenge.id} joined={mine.me !== null} open /> : null}
      </div>
      {open ? <ClubChallengeMembers clubId={clubId} challengeId={item.challenge.id} target={item.challenge.target} /> : null}
    </li>
  );
};

export const ClubChallenges = ({ clubId, canJoin }: ClubChallengesProps) => {
  const t = useTranslations("challenges.club");
  const query = useQuery({
    queryKey: ["social", "clubs", clubId, "challenges"],
    queryFn: () => apiFetch<ClubChallengeResponse[]>(endpoints.social.clubChallenges(clubId)),
    retry: shouldRetry,
  });
  const mine = useChallenges();

  if (query.isPending) {
    return <Skeleton aria-hidden className="h-32 w-full" />;
  }

  if (query.isError) {
    return <ErrorState message={t("unavailable")} onRetry={() => void query.refetch()} />;
  }

  return query.data.length === 0 ? (
    <EmptyState title={t("empty")} />
  ) : (
    <ul className="flex flex-col gap-3">
      {query.data.map((item) => (
        <ClubChallengeItem
          key={item.challenge.id}
          clubId={clubId}
          item={item}
          canJoin={canJoin}
          mine={mine.data?.find((candidate) => candidate.challenge.id === item.challenge.id)}
        />
      ))}
    </ul>
  );
};
