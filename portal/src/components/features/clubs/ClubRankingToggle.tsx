"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { toast } from "sonner";
import { Label } from "@/components/ui/Label";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { clubRankingKeyPrefix, setRankingVisibility } from "@/lib/clubs/ranking";

export interface ClubRankingToggleProps {
  clubId: string;
  visible: boolean;
}

export const ClubRankingToggle = ({ clubId, visible }: ClubRankingToggleProps) => {
  const t = useTranslations("clubs.ranking.toggle");
  const toMessage = useProblemMessage();
  const queryClient = useQueryClient();
  const inputId = useId();
  const helpId = useId();
  const mutation = useMutation({
    mutationFn: (next: boolean) => setRankingVisibility(clubId, next),
    onSuccess: async (_result, next) => {
      toast.success(t(next ? "enabled" : "disabled"));
      await queryClient.invalidateQueries({ queryKey: clubRankingKeyPrefix(clubId) });
    },
    onError: (error) => toast.error(toMessage(error)),
  });

  return (
    <div className="flex items-start gap-3 rounded-md border border-border p-4">
      <input
        id={inputId}
        type="checkbox"
        role="switch"
        checked={mutation.isPending ? mutation.variables : visible}
        disabled={mutation.isPending}
        onChange={(event) => mutation.mutate(event.target.checked)}
        aria-describedby={helpId}
        className="mt-1 size-4"
      />
      <div className="flex flex-col gap-1">
        <Label htmlFor={inputId}>{t("label")}</Label>
        <p id={helpId} className="text-sm leading-relaxed text-muted-foreground text-start">
          {t("help")}
        </p>
      </div>
    </div>
  );
};
