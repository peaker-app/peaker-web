"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ProfileCard, ProfileCardFallback } from "@/components/features/social/ProfileCard";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { useProfileCards } from "@/hooks/useProfileCards";
import { apiFetch, buildQuery } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { ClubChallengeMemberResponse, PagedResponse } from "@/types/api";
import { BadgeMark } from "./BadgeMark";
import { ChallengeProgressBar } from "./ChallengeProgressBar";

export interface ClubChallengeMembersProps {
  clubId: string;
  challengeId: string;
  target: number;
}

const MemberMeta = ({ member, target }: { member: ClubChallengeMemberResponse; target: number }) => {
  const t = useTranslations("challenges.card");

  return (
    <span className="flex flex-col gap-1">
      <ChallengeProgressBar progress={member.progress} target={target} label={t("progressLabel")} />
      {member.badgeEarnedAtUtc ? <BadgeMark earnedAtUtc={member.badgeEarnedAtUtc} /> : null}
    </span>
  );
};

export const ClubChallengeMembers = ({ clubId, challengeId, target }: ClubChallengeMembersProps) => {
  const t = useTranslations("challenges.club");
  const clubs = useTranslations("clubs");
  const social = useTranslations("social.card");
  const query = useInfiniteQuery({
    queryKey: ["social", "clubs", clubId, "challenges", challengeId, "members"],
    queryFn: ({ pageParam }) =>
      apiFetch<PagedResponse<ClubChallengeMemberResponse>>(
        `${endpoints.social.clubChallengeMembers(clubId, challengeId)}${buildQuery({ page: pageParam, size: 20 })}`,
      ),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    retry: shouldRetry,
  });
  const members = query.data?.pages.flatMap((page) => page.items) ?? [];
  const { data: cards } = useProfileCards(members.flatMap((member) => (member.userId ? [member.userId] : [])));

  if (query.isPending) {
    return <Skeleton aria-hidden className="h-24 w-full" />;
  }

  if (members.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("membersEmpty")}</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {members.map((member, index) => {
          const card = member.userId ? cards?.get(member.userId) : undefined;
          const meta = <MemberMeta member={member} target={target} />;

          return card ? (
            <ProfileCard key={card.userId} card={card} meta={meta} />
          ) : (
            <ProfileCardFallback
              key={member.userId ?? `unknown-${index}`}
              meta={meta}
              label={member.userId ? social("unavailable") : clubs("members.unknown")}
            />
          );
        })}
      </ul>
      {query.hasNextPage ? (
        <Button variant="outline" size="sm" className="self-start" disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
          {clubs("members.loadMore")}
        </Button>
      ) : null}
    </div>
  );
};
