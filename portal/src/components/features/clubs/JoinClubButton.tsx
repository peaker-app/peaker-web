"use client";

import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { Link, useRouter } from "@/i18n/navigation";
import { decideClubInvitation, isJoinRefused, joinClub, leaveClub } from "@/lib/clubs/clubs";
import type { ClubDetailResponse, ClubMembershipStatus } from "@/types/api";

export interface JoinClubButtonProps {
  club: ClubDetailResponse;
  signedIn: boolean;
}

type JoinAction = "join" | "accept" | "withdraw" | "leave";

const actionFor = (club: ClubDetailResponse): JoinAction | "owner" => {
  if (club.myRole === "Owner") {
    return "owner";
  }

  if (club.myRole) {
    return "leave";
  }

  if (club.myStatus === "Invited") {
    return "accept";
  }

  return club.myStatus === "Requested" ? "withdraw" : "join";
};

const run = async (action: JoinAction, clubId: string): Promise<ClubMembershipStatus | undefined> => {
  if (action === "join") {
    return (await joinClub(clubId)).status;
  }

  await (action === "accept" ? decideClubInvitation(clubId, "accept") : leaveClub(clubId));

  return undefined;
};

const useJoinMutation = (club: ClubDetailResponse, onRefused: (message: string) => void) => {
  const t = useTranslations("clubs.join");
  const router = useRouter();
  const toMessage = useProblemMessage();

  return useMutation({
    mutationFn: (action: JoinAction) => run(action, club.id),
    onSuccess: (result, action) => {
      const requested = result === "Requested";
      toast.success(t(requested ? "requestSent" : `done.${action}`, { name: club.name }));
      router.refresh();
    },
    onError: (error) => (isJoinRefused(error) ? onRefused(t("refused")) : onRefused(toMessage(error))),
  });
};

export const JoinClubButton = ({ club, signedIn }: JoinClubButtonProps) => {
  const t = useTranslations("clubs.join");
  const [failure, setFailure] = useState("");
  const mutation = useJoinMutation(club, setFailure);
  const action = actionFor(club);

  if (!signedIn) {
    return (
      <Button asChild variant="outline">
        <Link href={{ pathname: "/login", query: { next: `/clubs/${club.slug}` } }}>{t("signIn")}</Link>
      </Button>
    );
  }

  if (action === "owner") {
    return <p className="max-w-xs text-sm leading-relaxed text-muted-foreground text-start">{t("ownerHint")}</p>;
  }

  const label = action === "join" ? t(club.joinPolicy === "Open" ? "join" : "request") : t(action);

  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        variant={action === "join" || action === "accept" ? "primary" : "outline"}
        disabled={mutation.isPending}
        aria-busy={mutation.isPending}
        onClick={() => {
          setFailure("");
          mutation.mutate(action);
        }}
      >
        {label}
      </Button>
      {club.myStatus === "Requested" ? <p className="text-sm text-muted-foreground">{t("requested")}</p> : null}
      <p role="status" className="max-w-xs text-sm leading-relaxed text-destructive empty:hidden">{failure}</p>
    </div>
  );
};
