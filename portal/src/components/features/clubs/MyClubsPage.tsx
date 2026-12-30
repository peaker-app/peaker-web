"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { Link } from "@/i18n/navigation";
import { apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { clubInvitationsKey, decideClubInvitation, myClubsKey } from "@/lib/clubs/clubs";
import type { ClubInvitationResponse, MyClubsResponse } from "@/types/api";
import { ClubCard } from "./ClubCard";

const Invitations = () => {
  const t = useTranslations("clubs.mine");
  const toMessage = useProblemMessage();
  const queryClient = useQueryClient();
  const invitations = useQuery({
    queryKey: clubInvitationsKey,
    queryFn: () => apiFetch<ClubInvitationResponse[]>(endpoints.social.myClubInvitations),
    retry: shouldRetry,
  });

  const decide = async (invitation: ClubInvitationResponse, decision: "accept" | "decline") => {
    try {
      await decideClubInvitation(invitation.club.id, decision);
      toast.success(t(`done.${decision}`, { name: invitation.club.name }));
    } catch (error) {
      toast.error(toMessage(error));
    }

    await queryClient.invalidateQueries({ queryKey: clubInvitationsKey });
    await queryClient.invalidateQueries({ queryKey: myClubsKey });
  };

  if (!invitations.data?.length) {
    return null;
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg leading-relaxed font-semibold text-start">{t("invitationsHeading")}</h2>
      <ul className="flex flex-col gap-3">
        {invitations.data.map((invitation) => (
          <ClubCard
            key={invitation.club.id}
            club={invitation.club}
            actions={
              <>
                <Button size="sm" aria-label={t("acceptLabel", { name: invitation.club.name })} onClick={() => void decide(invitation, "accept")}>{t("accept")}</Button>
                <Button size="sm" variant="ghost" aria-label={t("declineLabel", { name: invitation.club.name })} onClick={() => void decide(invitation, "decline")}>{t("decline")}</Button>
              </>
            }
          />
        ))}
      </ul>
    </section>
  );
};

const Memberships = () => {
  const t = useTranslations("clubs");
  const toMessage = useProblemMessage();
  const mine = useQuery({ queryKey: myClubsKey, queryFn: () => apiFetch<MyClubsResponse>(endpoints.social.myClubs), retry: shouldRetry });

  if (mine.isPending) {
    return <Skeleton aria-hidden className="h-32 w-full" />;
  }

  if (mine.isError) {
    return <ErrorState message={toMessage(mine.error)} onRetry={() => void mine.refetch()} />;
  }

  if (mine.data.memberships.length === 0 && mine.data.pendingRequests.length === 0) {
    return (
      <EmptyState
        title={t("mine.emptyTitle")}
        description={t("mine.emptyDescription")}
        action={<Button asChild variant="outline"><Link href="/clubs">{t("mine.explore")}</Link></Button>}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <ul className="flex flex-col gap-3">
        {mine.data.memberships.map((entry) => (
          <ClubCard key={entry.club.id} club={entry.club} meta={<Badge variant="primary">{t(`roles.${entry.role}`)}</Badge>} />
        ))}
      </ul>
      {mine.data.pendingRequests.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg leading-relaxed font-semibold text-start">{t("mine.pendingHeading")}</h2>
          <ul className="flex flex-col gap-3">
            {mine.data.pendingRequests.map((club) => (
              <ClubCard key={club.id} club={club} meta={<Badge variant="outline">{t("mine.pending")}</Badge>} />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
};

export const MyClubsPage = () => (
  <div className="flex flex-col gap-6">
    <Invitations />
    <Memberships />
  </div>
);
