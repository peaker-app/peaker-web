"use client";

import { useQuery } from "@tanstack/react-query";
import { UserIcon } from "lucide-react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { useState } from "react";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Pagination } from "@/components/feedback/Pagination";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/Dialog";
import { Skeleton } from "@/components/ui/Skeleton";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { useProfileCards } from "@/hooks/useProfileCards";
import { apiFetch } from "@/lib/api/client";
import { kudosKey, kudosListPath } from "@/lib/social/kudos";
import type { KudoGiverResponse, KudosResponse, ProfileCardResponse } from "@/types/api";
import { ProfileCard, ProfileCardFallback } from "./ProfileCard";

export interface KudosListDialogProps {
  ascentId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const HiddenAccount = ({ meta }: { meta: string }) => {
  const t = useTranslations("social.kudos");

  return (
    <li className="flex items-center gap-3 rounded-md border border-border bg-card p-4">
      <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-full bg-muted">
        <UserIcon className="size-5 text-muted-foreground" />
      </span>
      <div className="flex min-w-0 flex-col">
        <span className="font-medium">{t("hiddenAccount")}</span>
        <span className="text-sm leading-relaxed text-muted-foreground">{meta}</span>
      </div>
    </li>
  );
};

const GiverRow = ({ giver, card }: { giver: KudoGiverResponse; card: ProfileCardResponse | undefined }) => {
  const format = useFormatter();
  const now = useNow();
  const meta = format.relativeTime(new Date(giver.givenAtUtc), now);

  if (giver.userId === null) {
    return <HiddenAccount meta={meta} />;
  }

  return card ? <ProfileCard card={card} meta={meta} /> : <ProfileCardFallback meta={meta} />;
};

const KudosList = ({ ascentId }: { ascentId: string }) => {
  const t = useTranslations("social.kudos");
  const toMessage = useProblemMessage();
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: [...kudosKey(ascentId), page],
    queryFn: () => apiFetch<KudosResponse>(kudosListPath(ascentId, page)),
    retry: shouldRetry,
  });
  const givers = query.data?.users.items ?? [];
  const cards = useProfileCards(givers.flatMap((giver) => (giver.userId ? [giver.userId] : [])));

  if (query.isPending) {
    return <Skeleton className="h-20 w-full" />;
  }

  if (query.isError) {
    return <ErrorState message={toMessage(query.error)} onRetry={() => void query.refetch()} />;
  }

  return givers.length === 0 ? (
    <p className="text-sm leading-relaxed text-muted-foreground">{t("empty")}</p>
  ) : (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {givers.map((giver, index) => (
          <GiverRow
            key={giver.userId ?? `hidden-${giver.givenAtUtc}-${index}`}
            giver={giver}
            card={giver.userId ? cards.data?.get(giver.userId) : undefined}
          />
        ))}
      </ul>
      <Pagination page={page} totalPages={query.data.users.totalPages} onPageChange={setPage} />
    </div>
  );
};

export const KudosListDialog = ({ ascentId, open, onOpenChange }: KudosListDialogProps) => {
  const t = useTranslations("social.kudos");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg leading-relaxed font-semibold">{t("listTitle")}</DialogTitle>
          <DialogDescription className="sr-only">{t("listDescription")}</DialogDescription>
        </DialogHeader>
        <div className="mt-4">{open ? <KudosList ascentId={ascentId} /> : null}</div>
      </DialogContent>
    </Dialog>
  );
};
