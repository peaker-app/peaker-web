"use client";

import type { InfiniteData, UseInfiniteQueryResult } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ClimberList } from "@/components/features/social/ClimberList";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/Dialog";
import type { FollowedClimberResponse, PagedResponse } from "@/types/api";

export type FollowedClimbersQuery = UseInfiniteQueryResult<InfiniteData<PagedResponse<FollowedClimberResponse>, unknown>, unknown>;

export interface FollowedClimbersDialogProps {
  peakName: string;
  query: FollowedClimbersQuery;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const FollowedClimbersDialog = ({ peakName, query, open, onOpenChange }: FollowedClimbersDialogProps) => {
  const t = useTranslations("peakDetail.followedClimbers");
  const climbers = query.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle dir="auto">{t("dialogTitle", { peak: peakName })}</DialogTitle>
          <DialogDescription>{t("dialogDescription")}</DialogDescription>
        </DialogHeader>
        <ClimberList climbers={climbers} />
        <DialogFooter>
          {query.hasNextPage ? (
            <Button variant="outline" disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
              {t("more")}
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
