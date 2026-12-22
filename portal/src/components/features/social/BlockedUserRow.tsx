"use client";

import { useFormatter, useNow, useTranslations } from "next-intl";
import { useState } from "react";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import type { BlockListItemResponse, ProfileCardResponse } from "@/types/api";
import { ProfileCard, ProfileCardFallback } from "./ProfileCard";

export interface UnblockVariables {
  userId: string;
  name: string;
}

export interface BlockedUserRowProps {
  item: BlockListItemResponse;
  card: ProfileCardResponse | undefined;
  onUnblock: (variables: UnblockVariables) => void;
}

const UnblockAction = ({ name, onConfirm }: { name: string; onConfirm: () => void }) => {
  const t = useTranslations("social.blocked");
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <Button
        variant="outline"
        className="min-h-11 flex-1 sm:flex-none"
        aria-label={t("unblockLabel", { name })}
        onClick={() => setConfirming(true)}
      >
        {t("unblock")}
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t("confirm.title", { name })}
        description={t("confirm.description")}
        confirmLabel={t("unblock")}
        onConfirm={() => {
          setConfirming(false);
          onConfirm();
        }}
      />
    </>
  );
};

export const BlockedUserRow = ({ item, card, onUnblock }: BlockedUserRowProps) => {
  const t = useTranslations("social");
  const format = useFormatter();
  const now = useNow();
  const name = card?.displayName ?? t("card.unavailable");
  const meta = t("blocked.since", {
    when: format.relativeTime(new Date(item.blockedAtUtc), now),
  });
  const actions = (
    <UnblockAction name={name} onConfirm={() => onUnblock({ userId: item.userId, name })} />
  );

  return card ? (
    <ProfileCard card={card} linked={false} meta={meta} actions={actions} />
  ) : (
    <ProfileCardFallback meta={meta} actions={actions} />
  );
};
