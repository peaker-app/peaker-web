"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { useProblemToast } from "@/hooks/useProblemToast";
import { useProfileCards } from "@/hooks/useProfileCards";
import { Link, useRouter } from "@/i18n/navigation";
import { removeMyCompanionTag, shownCompanions } from "@/lib/ascents/companions";

export interface CompanionTagsProps {
  ascentId: string;
  companionIds: readonly string[];
  viewerId?: string;
}

const RemoveMeButton = ({ ascentId }: { ascentId: string }) => {
  const t = useTranslations("ascents.companions");
  const router = useRouter();
  const showProblem = useProblemToast();
  const [confirming, setConfirming] = useState(false);
  const [removing, setRemoving] = useState(false);

  const remove = async () => {
    setRemoving(true);

    try {
      await removeMyCompanionTag(ascentId);
      toast.success(t("removed"));
      router.refresh();
    } catch (error) {
      showProblem(error);
    } finally {
      setRemoving(false);
    }
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="self-start"
        disabled={removing}
        aria-busy={removing}
        onClick={() => setConfirming(true)}
      >
        {t("removeMe")}
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t("confirmTitle")}
        description={t("confirmBody")}
        confirmLabel={t("removeMe")}
        onConfirm={() => {
          setConfirming(false);
          void remove();
        }}
      />
    </>
  );
};

export const CompanionTags = ({ ascentId, companionIds, viewerId }: CompanionTagsProps) => {
  const t = useTranslations("ascents.companions");
  const cards = useProfileCards(companionIds);
  const shown = shownCompanions(companionIds, cards.data);
  const tagged = viewerId !== undefined && companionIds.includes(viewerId);

  if (shown.length === 0 && !tagged) {
    return null;
  }

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg leading-relaxed font-semibold text-start">{t("heading")}</h2>
      {shown.length > 0 ? (
        <ul className="flex flex-wrap gap-x-3 gap-y-1">
          {shown.map((card) => (
            <li key={card.userId}>
              <Link href={`/climbers/${card.slug}`} dir="auto" className="font-medium hover:underline">
                {card.displayName}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {tagged ? <RemoveMeButton ascentId={ascentId} /> : null}
    </section>
  );
};
