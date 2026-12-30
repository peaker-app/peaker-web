"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { FollowedClimbersDialog, type FollowedClimbersQuery } from "@/components/features/peaks/FollowedClimbersDialog";
import { ProfileAvatar } from "@/components/features/profile/ProfileAvatar";
import { useSessionState } from "@/components/layout/HeaderAuthActions";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { useProfileCards } from "@/hooks/useProfileCards";
import { apiFetch } from "@/lib/api/client";
import { followedClimbersAvatars, followedClimbersKey, followedClimbersPath } from "@/lib/social/followedClimbers";
import type { FollowedClimberResponse, PagedResponse } from "@/types/api";

export interface FollowedClimbersProps {
  peakId: string;
  peakName: string;
}

const useFollowedClimbers = (peakId: string) =>
  useInfiniteQuery({
    queryKey: followedClimbersKey(peakId),
    queryFn: ({ pageParam }) => apiFetch<PagedResponse<FollowedClimberResponse>>(followedClimbersPath(peakId, pageParam)),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    retry: shouldRetry,
  });

const AvatarStack = ({ userIds }: { userIds: readonly string[] }) => {
  const { data: cards } = useProfileCards(userIds);

  return (
    <ul aria-hidden className="flex">
      {userIds.map((userId) => {
        const card = cards?.get(userId);

        return (
          <li key={userId} className="-ms-2 rounded-full ring-2 ring-card first:ms-0">
            <ProfileAvatar displayName={card?.displayName ?? "?"} avatarUrl={card?.avatarUrl ?? null} alt="" size="xs" />
          </li>
        );
      })}
    </ul>
  );
};

const Summary = ({ peakName, query }: { peakName: string; query: FollowedClimbersQuery }) => {
  const t = useTranslations("peakDetail.followedClimbers");
  const [open, setOpen] = useState(false);
  const first = query.data?.pages[0];

  if (!first || first.totalCount === 0) {
    return <p className="text-sm leading-relaxed text-muted-foreground text-start">{t("empty")}</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <AvatarStack userIds={first.items.slice(0, followedClimbersAvatars).map((item) => item.userId)} />
        <p className="text-sm leading-relaxed text-start">{t("summary", { count: first.totalCount })}</p>
      </div>
      <Button variant="outline" className="self-start" onClick={() => setOpen(true)}>
        {t("seeWho")}
      </Button>
      <FollowedClimbersDialog peakName={peakName} query={query} open={open} onOpenChange={setOpen} />
    </div>
  );
};

const FollowedClimbersSection = ({ peakId, peakName }: FollowedClimbersProps) => {
  const t = useTranslations("peakDetail.followedClimbers");
  const toMessage = useProblemMessage();
  const headingId = useId();
  const query = useFollowedClimbers(peakId);

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3 rounded-md border border-border bg-card p-6">
      <h2 id={headingId} className="text-lg leading-relaxed font-semibold text-start">
        {t("heading")}
      </h2>
      {query.isPending ? <Skeleton aria-hidden className="h-10 w-full" /> : null}
      {query.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {toMessage(query.error)}
        </p>
      ) : null}
      {query.isSuccess ? <Summary peakName={peakName} query={query} /> : null}
    </section>
  );
};

export const FollowedClimbers = (props: FollowedClimbersProps) => {
  const { data } = useSessionState();

  return data?.authenticated ? <FollowedClimbersSection {...props} /> : null;
};
