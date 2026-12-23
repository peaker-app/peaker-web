"use client";

import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { useProblemToast } from "@/hooks/useProblemToast";
import { useRouter } from "@/i18n/navigation";
import { deleteClub } from "@/lib/clubs/clubs";
import type { ClubDetailResponse } from "@/types/api";

export const DeleteClubSection = ({ club }: { club: ClubDetailResponse }) => {
  const t = useTranslations("clubs.delete");
  const router = useRouter();
  const showProblem = useProblemToast();
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");

  const confirm = async () => {
    try {
      await deleteClub(club.id);
      toast.success(t("deleted", { name: club.name }));
      router.push("/dashboard/clubs");
      router.refresh();
    } catch (error) {
      showProblem(error);
    }
  };

  return (
    <section className="flex max-w-xl flex-col gap-3 rounded-md border border-destructive p-4">
      <h2 className="text-lg leading-relaxed font-semibold text-start">{t("heading")}</h2>
      <p className="text-sm leading-relaxed text-muted-foreground text-start">{t("description")}</p>
      <Button variant="destructive" className="self-start" onClick={() => setOpen(true)}>{t("action")}</Button>
      <ConfirmDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          setTyped("");
        }}
        title={t("confirmTitle", { name: club.name })}
        description={t("confirmBody")}
        confirmLabel={t("action")}
        confirmDisabled={typed.trim() !== club.name}
        onConfirm={() => {
          setOpen(false);
          void confirm();
        }}
      >
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={inputId}>{t("typeName", { name: club.name })}</Label>
          <Input id={inputId} dir="auto" value={typed} onChange={(event) => setTyped(event.target.value)} />
        </div>
      </ConfirmDialog>
    </section>
  );
};
