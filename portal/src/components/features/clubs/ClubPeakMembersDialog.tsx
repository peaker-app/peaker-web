"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ClimberList } from "@/components/features/social/ClimberList";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/Dialog";
import { Skeleton } from "@/components/ui/Skeleton";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { apiFetch } from "@/lib/api/client";
import { clubPeakMembersKey, clubPeakMembersPath, unnamedClimbers } from "@/lib/clubs/clubs";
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

export const ClubPeakMembersDialog = ({ clubId, peak, onClose }: ClubPeakMembersDialogProps) => {
  const t = useTranslations("clubs.peaks");
  const members = useTranslations("clubs.members");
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
          <DialogDescription className="sr-only">{t("onlyPublic")}</DialogDescription>
        </DialogHeader>
        {query.isPending ? <Skeleton aria-hidden className="h-24 w-full" /> : null}
        {query.isError ? <p role="alert" className="text-sm text-destructive">{toMessage(query.error)}</p> : null}
        <ClimberList climbers={climbers} unknownLabel={members("unknown")} />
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
