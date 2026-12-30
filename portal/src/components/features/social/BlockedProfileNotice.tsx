"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BanIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { useProblemToast } from "@/hooks/useProblemToast";
import { useRouter } from "@/i18n/navigation";
import { ApiError } from "@/lib/api/client";
import { blocksKey, unblockUser } from "@/lib/social/blocks";

export interface BlockedProfileNoticeProps {
  userId: string;
  displayName: string;
}

const isAlreadyGone = (error: unknown): boolean =>
  error instanceof ApiError && error.problem.status === 404;

export const BlockedProfileNotice = ({ userId, displayName }: BlockedProfileNoticeProps) => {
  const t = useTranslations("social.blockedProfile");
  const router = useRouter();
  const queryClient = useQueryClient();
  const showProblem = useProblemToast();

  const showProfile = () => {
    void queryClient.invalidateQueries({ queryKey: blocksKey });
    toast.success(t("unblocked", { name: displayName }));
    router.refresh();
  };

  const mutation = useMutation({
    mutationFn: () => unblockUser(userId),
    onSuccess: showProfile,
    onError: (error) => (isAlreadyGone(error) ? showProfile() : showProblem(error)),
  });

  return (
    <Alert>
      <BanIcon aria-hidden />
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <AlertTitle>{t("title")}</AlertTitle>
          <AlertDescription>{t("description", { name: displayName })}</AlertDescription>
        </div>
        <Button variant="outline" className="self-start" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
          {t("unblock")}
        </Button>
      </div>
    </Alert>
  );
};
