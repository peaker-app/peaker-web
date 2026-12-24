"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { ProfileCard, ProfileCardFallback } from "@/components/features/social/ProfileCard";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/Dialog";
import { Skeleton } from "@/components/ui/Skeleton";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { useProfileCards } from "@/hooks/useProfileCards";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { apiFetch } from "@/lib/api/client";
import { clubPeakMembersKey, clubPeakMembersPath, unnamedClimbers } from "@/lib/clubs/clubs";
import { parseDateOnly } from "@/lib/format";
import type { ClubPeakMemberResponse, ClubPeakResponse, PagedResponse } from "@/types/api";

export interface ClubPeakMembersDialogProps {
  clubId: string;
  peak: ClubPeakResponse | undefined;
  onClose: () => void;
}

const usePeakClimbers = (clubId: string, peak: ClubPeakResponse | undefined) =>
  useInfiniteQuery({
    queryKey: clubPeakMembersKey(clubId, peak?.peakId ?? ""),
    queryFn: ({ pageParam }) =>
      apiFetch<PagedResponse<ClubPeakMemberResponse>>(clubPeakMembersPath(clubId, peak?.peakId ?? "", pageParam)),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    enabled: peak !== undefined,
    retry: shouldRetry,
  });

const ClimberList = ({ climbers }: { climbers: readonly ClubPeakMemberResponse[] }) => {
  const t = useTranslations("clubs");
  const format = useFormatter();
  const { data: cards } = useProfileCards(climbers.flatMap((climber) => (climber.userId ? [climber.userId] : [])));

  return (
    <ul className="flex max-h-96 flex-col gap-2 overflow-y-auto">
      {climbers.map((climber, index) => {
        const date = parseDateOnly(climber.lastAscentDate);
        const meta = t("peaks.climberMeta", {
          count: climber.ascentCount,
          date: date ? format.dateTime(date, { dateStyle: "medium" }) : climber.lastAscentDate,
        });
        const card = climber.userId ? cards?.get(climber.userId) : undefined;

        return card ? (
          <ProfileCard key={card.userId} card={card} meta={meta} />
        ) : (
          <ProfileCardFallback
            key={climber.userId ?? `unknown-${index}`}
            meta={meta}
            label={climber.userId ? undefined : t("members.unknown")}
          />
        );
      })}
    </ul>
  );
};

export const ClubPeakMembersDialog = ({ clubId, peak, onClose }: ClubPeakMembersDialogProps) => {
  const t = useTranslations("clubs.peaks");
  const toMessage = useProblemMessage();
  const query = usePeakClimbers(clubId, peak);
  const climbers = query.data?.pages.flatMap((page) => page.items) ?? [];
  const named = query.data?.pages[0]?.totalCount ?? 0;
  const unnamed = peak && query.isSuccess ? unnamedClimbers(peak.memberCount, named) : 0;

  return (
    <Dialog open={peak !== undefined} onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle dir="auto">{t("dialogTitle", { peak: peak?.peakName ?? "" })}</DialogTitle>
          <DialogDescription>{t("onlyPublic")}</DialogDescription>
        </DialogHeader>
        {query.isPending ? <Skeleton aria-hidden className="h-24 w-full" /> : null}
        {query.isError ? <p role="alert" className="text-sm text-destructive">{toMessage(query.error)}</p> : null}
        <ClimberList climbers={climbers} />
        {unnamed > 0 ? <p className="text-sm leading-relaxed text-muted-foreground">{t("unnamed", { count: unnamed })}</p> : null}
        <DialogFooter>
          {query.hasNextPage ? (
            <Button variant="outline" disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
              {t("moreClimbers")}
            </Button>
          ) : null}
          <DialogClose asChild>
            <Button>{t("close")}</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
