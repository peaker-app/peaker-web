"use client";

import { useFormatter, useNow, useTranslations } from "next-intl";
import { useState } from "react";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import type { RequestAction, RequestsTab } from "@/lib/social/followRequests";
import type { FollowListItemResponse, ProfileCardResponse } from "@/types/api";
import { ProfileCard, ProfileCardFallback } from "./ProfileCard";

export interface FollowRequestRowProps {
  tab: RequestsTab;
  item: FollowListItemResponse;
  card: ProfileCardResponse | undefined;
  onAction: (action: RequestAction, userId: string) => void;
}

const ReceivedActions = ({
  name,
  onAction,
}: {
  name: string;
  onAction: (action: RequestAction) => void;
}) => {
  const t = useTranslations("social.requests");

  return (
    <>
      <Button
        className="min-h-11 flex-1 sm:flex-none"
        aria-label={t("acceptLabel", { name })}
        onClick={() => onAction("accept")}
      >
        {t("accept")}
      </Button>
      <Button
        variant="outline"
        className="min-h-11 flex-1 sm:flex-none"
        aria-label={t("rejectLabel", { name })}
        onClick={() => onAction("reject")}
      >
        {t("reject")}
      </Button>
    </>
  );
};

const SentActions = ({
  name,
  onAction,
}: {
  name: string;
  onAction: (action: RequestAction) => void;
}) => {
  const t = useTranslations("social.requests");
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <Button
        variant="outline"
        className="min-h-11 flex-1 sm:flex-none"
        aria-label={t("cancelLabel", { name })}
        onClick={() => setConfirming(true)}
      >
        {t("cancel")}
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t("cancelConfirm.title", { name })}
        description={t("cancelConfirm.description")}
        confirmLabel={t("cancel")}
        onConfirm={() => {
          setConfirming(false);
          onAction("cancel");
        }}
      />
    </>
  );
};

export const FollowRequestRow = ({ tab, item, card, onAction }: FollowRequestRowProps) => {
  const t = useTranslations("social.card");
  const format = useFormatter();
  const now = useNow();
  const name = card?.displayName ?? t("unavailable");
  const meta = format.relativeTime(new Date(item.sinceUtc), now);
  const act = (action: RequestAction) => onAction(action, item.userId);
  const actions =
    tab === "received" ? (
      <ReceivedActions name={name} onAction={act} />
    ) : (
      <SentActions name={name} onAction={act} />
    );

  return card ? (
    <ProfileCard card={card} meta={meta} actions={actions} />
  ) : (
    <ProfileCardFallback meta={meta} actions={actions} />
  );
};
