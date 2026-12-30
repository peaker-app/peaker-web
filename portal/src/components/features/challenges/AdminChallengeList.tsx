"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Pagination } from "@/components/feedback/Pagination";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { usePagedQuery } from "@/hooks/usePagedQuery";
import { useProblemToast } from "@/hooks/useProblemToast";
import { endpoints } from "@/lib/api/endpoints";
import { hasStarted, withdrawChallenge } from "@/lib/challenges/challenges";
import { useChallengeTitle } from "@/lib/challenges/useChallengeTitle";
import type { AdminChallengeResponse } from "@/types/api";
import { AmendChallengeDialog } from "./AmendChallengeDialog";

const AdminChallengeRow = ({ item, today }: { item: AdminChallengeResponse; today: Date }) => {
  const t = useTranslations("challenges.admin.list");
  const title = useChallengeTitle();
  const showProblem = useProblemToast();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const published = item.status === "Published";

  const withdraw = async () => {
    try {
      await withdrawChallenge(item.challenge.id);
      toast.success(t("withdrawn"));
      await queryClient.invalidateQueries({ queryKey: ["admin", "challenges"] });
    } catch (error) {
      showProblem(error);
    }
  };

  return (
    <li className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="font-medium text-start">{title(item.challenge)}</span>
        <span className="text-sm leading-relaxed text-muted-foreground">
          {t("counts", { participants: item.participants, badges: item.badges })}
        </span>
      </div>
      <Badge variant={published ? "primary" : "neutral"}>{t(`status.${item.status}`)}</Badge>
      {published ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" disabled={hasStarted(item.challenge, today)} onClick={() => setEditing(true)}>
            {t("edit")}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setWithdrawing(true)}>{t("withdraw")}</Button>
        </div>
      ) : null}
      {editing ? <AmendChallengeDialog challenge={item.challenge} open={editing} onOpenChange={setEditing} /> : null}
      <ConfirmDialog
        open={withdrawing}
        onOpenChange={setWithdrawing}
        title={t("withdrawTitle")}
        description={t("withdrawBody")}
        confirmLabel={t("withdraw")}
        onConfirm={() => {
          setWithdrawing(false);
          void withdraw();
        }}
      />
    </li>
  );
};

export const AdminChallengeList = ({ now }: { now: string }) => {
  const t = useTranslations("challenges.admin.list");
  const [page, setPage] = useState(1);
  const query = usePagedQuery<AdminChallengeResponse>(["admin", "challenges"], endpoints.social.adminChallenges, { page, size: 20 });
  const today = new Date(now);

  if (query.isPending) {
    return <Skeleton aria-hidden className="h-32 w-full" />;
  }

  if (query.isError) {
    return <ErrorState message={t("unavailable")} onRetry={() => void query.refetch()} />;
  }

  return query.data.items.length === 0 ? (
    <EmptyState title={t("empty")} />
  ) : (
    <>
      <ul className="flex flex-col gap-3">
        {query.data.items.map((item) => (
          <AdminChallengeRow key={item.challenge.id} item={item} today={today} />
        ))}
      </ul>
      <Pagination page={query.data.page} totalPages={query.data.totalPages} onPageChange={setPage} />
    </>
  );
};
