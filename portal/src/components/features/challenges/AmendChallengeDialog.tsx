"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { FormField } from "@/components/forms/FormField";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { useTranslateProblem } from "@/hooks/useProblemToast";
import { ApiError } from "@/lib/api/client";
import { amendChallenge, challengeLimits, needsAltitude } from "@/lib/challenges/challenges";
import type { ChallengeInfo } from "@/types/api";

export interface AmendChallengeDialogProps {
  challenge: ChallengeInfo;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const AmendChallengeDialog = ({ challenge, open, onOpenChange }: AmendChallengeDialogProps) => {
  const t = useTranslations("challenges.admin.list");
  const form = useTranslations("challenges.admin.form");
  const translate = useTranslateProblem();
  const queryClient = useQueryClient();
  const [target, setTarget] = useState(String(challenge.target));
  const [altitude, setAltitude] = useState(String(challenge.minAltitudeMeters ?? 3000));
  const [error, setError] = useState<string>();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
      await amendChallenge(challenge.id, Number(target), needsAltitude(challenge.kind) ? Number(altitude) : null);
      toast.success(t("amended"));
      onOpenChange(false);
      await queryClient.invalidateQueries({ queryKey: ["admin", "challenges"] });
    } catch (failure) {
      setError(failure instanceof ApiError ? translate(failure.problem) : form("failed"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("editTitle")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-4">
          <FormField id="amend-target" label={form("target")}>
            {({ describedBy }) => (
              <Input id="amend-target" type="number" dir="ltr" min={challengeLimits.minTarget} max={challengeLimits.maxTarget} value={target} aria-describedby={describedBy} onChange={(event) => setTarget(event.target.value)} />
            )}
          </FormField>
          {needsAltitude(challenge.kind) ? (
            <FormField id="amend-altitude" label={form("altitude")}>
              {({ describedBy }) => (
                <Input id="amend-altitude" type="number" dir="ltr" min={challengeLimits.minAltitude} max={challengeLimits.maxAltitude} value={altitude} aria-describedby={describedBy} onChange={(event) => setAltitude(event.target.value)} />
              )}
            </FormField>
          ) : null}
          {error ? <p role="alert" className="text-sm text-destructive text-start">{error}</p> : null}
          <DialogFooter>
            <Button type="submit">{t("editSubmit")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
