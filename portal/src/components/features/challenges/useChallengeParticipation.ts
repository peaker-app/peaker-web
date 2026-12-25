"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { useProblemToast } from "@/hooks/useProblemToast";
import { ApiError } from "@/lib/api/client";
import { hasCode } from "@/lib/api/problem";
import { joinChallenge, leaveChallenge } from "@/lib/challenges/challenges";

export const useChallengeParticipation = (challengeId: string) => {
  const t = useTranslations("challenges.card");
  const queryClient = useQueryClient();
  const showProblem = useProblemToast();
  const [busy, setBusy] = useState(false);

  const run = async (request: () => Promise<void>, success: string) => {
    setBusy(true);

    try {
      await request();
      toast.success(success);
    } catch (error) {
      if (error instanceof ApiError && hasCode(error.problem, "Challenge.NotFound")) {
        toast.error(t("notAvailable"));
      } else if (!(error instanceof ApiError && hasCode(error.problem, "Challenge.AlreadyJoined"))) {
        showProblem(error);
      }
    } finally {
      setBusy(false);
      await queryClient.invalidateQueries({ queryKey: ["social"] });
    }
  };

  return {
    busy,
    join: () => run(() => joinChallenge(challengeId), t("joined")),
    leave: () => run(() => leaveChallenge(challengeId), t("left")),
  };
};

