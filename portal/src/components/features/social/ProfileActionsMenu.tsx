"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { EllipsisIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { ReportDialog } from "@/components/features/moderation/ReportDialog";
import { Button } from "@/components/ui/Button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/Popover";
import { useProblemToast } from "@/hooks/useProblemToast";
import { useRouter } from "@/i18n/navigation";
import { ApiError } from "@/lib/api/client";
import {
  blocksKey,
  blockUser,
  isAlreadyBlocked,
  profileActionsFor,
  removeFollower,
  type ConfirmableProfileAction,
  type ProfileAction,
} from "@/lib/social/blocks";
import type { Relationship } from "@/types/api";

export interface ProfileActionsMenuProps {
  userId: string;
  displayName: string;
  relationship: Relationship;
}

const isAlreadyGone = (error: unknown): boolean =>
  error instanceof ApiError && error.problem.status === 404;

const useBlockMutation = ({ userId, displayName }: ProfileActionsMenuProps) => {
  const t = useTranslations("social.actions.block");
  const router = useRouter();
  const queryClient = useQueryClient();
  const showProblem = useProblemToast();

  const showBlockedCard = () => {
    void queryClient.invalidateQueries({ queryKey: blocksKey });
    toast.success(t("done", { name: displayName }));
    router.refresh();
  };

  return useMutation({
    mutationFn: () => blockUser(userId),
    onSuccess: showBlockedCard,
    onError: (error) => (isAlreadyBlocked(error) ? showBlockedCard() : showProblem(error)),
  });
};

const useRemoveFollowerMutation = ({ userId, displayName }: ProfileActionsMenuProps) => {
  const t = useTranslations("social.actions.removeFollower");
  const router = useRouter();
  const showProblem = useProblemToast();

  return useMutation({
    mutationFn: () => removeFollower(userId),
    onSuccess: () => {
      toast.success(t("done", { name: displayName }));
      router.refresh();
    },
    onError: (error) => (isAlreadyGone(error) ? router.refresh() : showProblem(error)),
  });
};

const ActionDialog = ({
  action,
  props,
  onClose,
}: {
  action: ConfirmableProfileAction | null;
  props: ProfileActionsMenuProps;
  onClose: () => void;
}) => {
  const t = useTranslations("social.actions");
  const block = useBlockMutation(props);
  const remove = useRemoveFollowerMutation(props);
  const shown = action ?? "block";

  return (
    <ConfirmDialog
      open={action !== null}
      onOpenChange={(open) => (open ? undefined : onClose())}
      title={t(`${shown}.title`, { name: props.displayName })}
      description={t(`${shown}.description`)}
      confirmLabel={t(`${shown}.action`)}
      onConfirm={() => {
        onClose();
        (shown === "block" ? block : remove).mutate();
      }}
    />
  );
};

export const ProfileActionsMenu = (props: ProfileActionsMenuProps) => {
  const t = useTranslations("social.actions");
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState<ProfileAction | null>(null);

  const choose = (chosen: ProfileAction) => {
    setOpen(false);
    setAction(chosen);
  };

  const confirmable = action === "report" ? null : action;

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="icon" aria-label={t("trigger", { name: props.displayName })}>
            <EllipsisIcon aria-hidden />
          </Button>
        </PopoverTrigger>
        <PopoverContent>
          <ul className="flex flex-col">
            {profileActionsFor(props.relationship).map((item) => (
              <li key={item}>
                <Button
                  variant="ghost"
                  className="w-full justify-start"
                  onClick={() => choose(item)}
                >
                  {t(`${item}.menuItem`)}
                </Button>
              </li>
            ))}
          </ul>
        </PopoverContent>
      </Popover>
      <ActionDialog action={confirmable} props={props} onClose={() => setAction(null)} />
      <ReportDialog
        target={{ type: "Profile", id: props.userId }}
        open={action === "report"}
        onOpenChange={(next) => (next ? undefined : setAction(null))}
      />
    </>
  );
};
