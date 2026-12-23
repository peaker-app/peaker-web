"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { UserIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { useProfileCards } from "@/hooks/useProfileCards";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { apiFetch } from "@/lib/api/client";
import { clubMembersKey, clubMembersPath } from "@/lib/clubs/clubs";
import type { ClubMemberResponse, PagedResponse, ProfileCardResponse } from "@/types/api";
import { ProfileCard } from "@/components/features/social/ProfileCard";

export interface ClubMembersListProps {
  clubId: string;
  actions?: (member: ClubMemberResponse, card: ProfileCardResponse | undefined) => ReactNode;
}

export const useClubMembers = (clubId: string) =>
  useInfiniteQuery({
    queryKey: clubMembersKey(clubId),
    queryFn: ({ pageParam }) => apiFetch<PagedResponse<ClubMemberResponse>>(clubMembersPath(clubId, pageParam)),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    retry: shouldRetry,
  });

const AnonymousMember = ({ role, label }: { role: string; label: string }) => {
  const t = useTranslations("clubs");

  return (
    <li className="flex items-center gap-3 rounded-md border border-border bg-card p-4">
      <span aria-hidden className="flex size-10 items-center justify-center rounded-full bg-muted">
        <UserIcon className="size-5 text-muted-foreground" />
      </span>
      <span className="font-medium text-muted-foreground">{label}</span>
      <Badge variant="neutral">{t(`roles.${role}`)}</Badge>
    </li>
  );
};

export const ClubMembersList = ({ clubId, actions }: ClubMembersListProps) => {
  const t = useTranslations("clubs");
  const social = useTranslations("social.card");
  const toMessage = useProblemMessage();
  const query = useClubMembers(clubId);
  const members = query.data?.pages.flatMap((page) => page.items) ?? [];
  const ids = members.flatMap((member) => (member.userId ? [member.userId] : []));
  const { data: cards } = useProfileCards(ids);

  if (query.isPending) {
    return <Skeleton aria-hidden className="h-32 w-full" />;
  }

  if (query.isError) {
    return <p role="alert" className="text-sm text-destructive">{toMessage(query.error)}</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {members.length === 0 ? <p className="text-sm text-muted-foreground">{t("members.empty")}</p> : null}
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {members.map((member, index) => {
          const card = member.userId ? cards?.get(member.userId) : undefined;

          return member.userId && card ? (
            <ProfileCard
              key={member.userId}
              card={card}
              meta={<Badge variant="neutral">{t(`roles.${member.role}`)}</Badge>}
              actions={actions?.(member, card)}
            />
          ) : (
            <AnonymousMember
              key={member.userId ?? `unknown-${index}`}
              role={member.role}
              label={member.userId ? social("unavailable") : t("members.unknown")}
            />
          );
        })}
      </ul>
      {query.hasNextPage ? (
        <Button variant="outline" size="sm" className="self-start" disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
          {t("members.loadMore")}
        </Button>
      ) : null}
    </div>
  );
};
