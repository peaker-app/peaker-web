"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { useChallengeParticipation } from "./useChallengeParticipation";

export interface ChallengeActionsProps {
  challengeId: string;
  joined: boolean;
  open: boolean;
}

export const ChallengeActions = ({ challengeId, joined, open }: ChallengeActionsProps) => {
  const t = useTranslations("challenges.card");
  const { busy, join, leave } = useChallengeParticipation(challengeId);
  const [confirming, setConfirming] = useState(false);

  if (!open) {
    return null;
  }

  return joined ? (
    <>
      <Button variant="outline" size="sm" disabled={busy} aria-busy={busy} onClick={() => setConfirming(true)}>
        {t("leave")}
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t("leaveTitle")}
        description={t("leaveBody")}
        confirmLabel={t("leave")}
        onConfirm={() => {
          setConfirming(false);
          void leave();
        }}
      />
    </>
  ) : (
    <Button size="sm" disabled={busy} aria-busy={busy} onClick={() => void join()}>
      {t("join")}
    </Button>
  );
};
