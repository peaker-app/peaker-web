"use client";

import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { useProblemToast } from "@/hooks/useProblemToast";
import { useRouter } from "@/i18n/navigation";
import { ApiError, apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";

export type FollowListAction = "removeFollower" | "unfollow";

export interface FollowListRowActionProps {
  action: FollowListAction;
  userId: string;
  displayName: string;
}

const pathFor = (action: FollowListAction, userId: string): string =>
  action === "removeFollower"
    ? endpoints.social.follower(userId)
    : endpoints.social.follow(userId);

const isAlreadyGone = (error: unknown): boolean =>
  error instanceof ApiError && error.problem.status === 404;

export const FollowListRowAction = ({
  action,
  userId,
  displayName,
}: FollowListRowActionProps) => {
  const t = useTranslations(`social.lists.${action}`);
  const router = useRouter();
  const showProblem = useProblemToast();
  const [confirming, setConfirming] = useState(false);

  const mutation = useMutation({
    mutationFn: () => apiFetch<void>(pathFor(action, userId), { method: "DELETE" }),
    onSuccess: () => router.refresh(),
    onError: (error) => (isAlreadyGone(error) ? router.refresh() : showProblem(error)),
  });

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="min-h-11"
        disabled={mutation.isPending}
        aria-label={t("accessibleName", { name: displayName })}
        onClick={() => setConfirming(true)}
      >
        {t("action")}
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t("title", { name: displayName })}
        description={t("description")}
        confirmLabel={t("action")}
        onConfirm={() => {
          setConfirming(false);
          mutation.mutate();
        }}
      />
    </>
  );
};
