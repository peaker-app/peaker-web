"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { ProfileCard } from "@/components/features/social/ProfileCard";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { shouldRetry, usePagedQuery } from "@/hooks/usePagedQuery";
import { useProfileCards } from "@/hooks/useProfileCards";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { useRouter } from "@/i18n/navigation";
import { apiFetch, buildQuery } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import {
  changeClubRole,
  clubMembersKey,
  clubRequestsKey,
  decideClubRequest,
  inviteToClub,
  removeClubMember,
  transferClub,
} from "@/lib/clubs/clubs";
import { isSearchable, searchDebounceMs, searchTermMaxLength } from "@/lib/social/climberSearch";
import type { ClubDetailResponse, ClubMemberResponse, ClubRequestResponse, PagedResponse, ProfileCardResponse } from "@/types/api";
import { ClubMembersList } from "./ClubMembersList";

type MemberAction = "makeAdmin" | "removeAdmin" | "transfer" | "expel";

const confirmable: ReadonlySet<MemberAction> = new Set(["transfer", "expel"]);

const actionsFor = (viewerRole: ClubDetailResponse["myRole"], member: ClubMemberResponse): MemberAction[] => {
  if (member.role === "Owner" || !member.userId) {
    return [];
  }

  if (viewerRole === "Owner") {
    return [member.role === "Admin" ? "removeAdmin" : "makeAdmin", "transfer", "expel"];
  }

  return viewerRole === "Admin" && member.role === "Member" ? ["expel"] : [];
};

const perform = (clubId: string, userId: string, action: MemberAction) => {
  switch (action) {
    case "makeAdmin":
      return changeClubRole(clubId, userId, "Admin");
    case "removeAdmin":
      return changeClubRole(clubId, userId, "Member");
    case "transfer":
      return transferClub(clubId, userId);
    default:
      return removeClubMember(clubId, userId);
  }
};

const useClubRefresh = (clubId: string) => {
  const queryClient = useQueryClient();
  const router = useRouter();

  return async () => {
    await queryClient.invalidateQueries({ queryKey: clubMembersKey(clubId) });
    await queryClient.invalidateQueries({ queryKey: clubRequestsKey(clubId) });
    router.refresh();
  };
};

const MembersSection = ({ club }: { club: ClubDetailResponse }) => {
  const t = useTranslations("clubs.manage");
  const toMessage = useProblemMessage();
  const refresh = useClubRefresh(club.id);
  const [pending, setPending] = useState<{ action: MemberAction; card: ProfileCardResponse } | undefined>(undefined);

  const run = async (action: MemberAction, card: ProfileCardResponse) => {
    try {
      await perform(club.id, card.userId, action);
      toast.success(t(`done.${action}`, { name: card.displayName }));
    } catch (error) {
      toast.error(toMessage(error));
    }

    await refresh();
  };

  const choose = (action: MemberAction, card: ProfileCardResponse) =>
    confirmable.has(action) ? setPending({ action, card }) : void run(action, card);

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg leading-relaxed font-semibold text-start">{t("membersHeading")}</h2>
      <ClubMembersList
        clubId={club.id}
        actions={(member, card) =>
          card
            ? actionsFor(club.myRole, member).map((action) => (
                <Button key={action} variant="ghost" size="sm" aria-label={t(`label.${action}`, { name: card.displayName })} onClick={() => choose(action, card)}>
                  {t(`action.${action}`)}
                </Button>
              ))
            : null
        }
      />
      <ConfirmDialog
        open={pending !== undefined}
        onOpenChange={(open) => (open ? undefined : setPending(undefined))}
        title={pending ? t(`confirm.${pending.action}.title`, { name: pending.card.displayName }) : ""}
        description={pending ? t(`confirm.${pending.action}.body`, { name: pending.card.displayName }) : ""}
        confirmLabel={pending ? t(`action.${pending.action}`) : ""}
        onConfirm={() => {
          if (pending) {
            void run(pending.action, pending.card);
          }

          setPending(undefined);
        }}
      />
    </section>
  );
};

const RequestsSection = ({ club }: { club: ClubDetailResponse }) => {
  const t = useTranslations("clubs.manage");
  const toMessage = useProblemMessage();
  const refresh = useClubRefresh(club.id);
  const requests = useQuery({
    queryKey: clubRequestsKey(club.id),
    queryFn: () => apiFetch<PagedResponse<ClubRequestResponse>>(`${endpoints.social.clubRequests(club.id)}${buildQuery({ size: 50 })}`),
    retry: shouldRetry,
  });
  const items = requests.data?.items ?? [];
  const { data: cards } = useProfileCards(items.map((request) => request.userId));

  const decide = async (userId: string, decision: "accept" | "reject") => {
    try {
      await decideClubRequest(club.id, userId, decision);
    } catch (error) {
      toast.error(toMessage(error));
    }

    await refresh();
  };

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg leading-relaxed font-semibold text-start">{t("requestsHeading")}</h2>
      {requests.isSuccess && items.length === 0 ? <p className="text-sm text-muted-foreground">{t("noRequests")}</p> : null}
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {items.map((request) => {
          const card = cards?.get(request.userId);

          return card ? (
            <ProfileCard
              key={request.userId}
              card={card}
              actions={
                <>
                  <Button size="sm" aria-label={t("label.accept", { name: card.displayName })} onClick={() => void decide(request.userId, "accept")}>{t("action.accept")}</Button>
                  <Button size="sm" variant="ghost" aria-label={t("label.reject", { name: card.displayName })} onClick={() => void decide(request.userId, "reject")}>{t("action.reject")}</Button>
                </>
              }
            />
          ) : null;
        })}
      </ul>
    </section>
  );
};

const InviteSection = ({ club }: { club: ClubDetailResponse }) => {
  const t = useTranslations("clubs.manage");
  const toMessage = useProblemMessage();
  const inputId = useId();
  const [input, setInput] = useState("");
  const [invited, setInvited] = useState<ReadonlySet<string>>(new Set());
  const term = useDebouncedValue(input.trim(), searchDebounceMs);
  const results = usePagedQuery<ProfileCardResponse>(["profiles", "search", term], endpoints.profiles.search, {
    page: 1,
    size: 10,
    filters: { q: term },
    enabled: isSearchable(term),
  });

  const invite = async (card: ProfileCardResponse) => {
    try {
      await inviteToClub(club.id, card.userId);
      setInvited((current) => new Set(current).add(card.userId));
      toast.success(t("done.invite", { name: card.displayName }));
    } catch (error) {
      toast.error(toMessage(error));
    }
  };

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg leading-relaxed font-semibold text-start">{t("inviteHeading")}</h2>
      <Label htmlFor={inputId}>{t("inviteLabel")}</Label>
      <Input id={inputId} type="search" value={input} maxLength={searchTermMaxLength} onChange={(event) => setInput(event.target.value)} />
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {(results.data?.items ?? []).map((card) => (
          <ProfileCard
            key={card.userId}
            card={card}
            actions={
              <Button size="sm" variant="outline" disabled={invited.has(card.userId)} aria-label={t("label.invite", { name: card.displayName })} onClick={() => void invite(card)}>
                {invited.has(card.userId) ? t("action.invited") : t("action.invite")}
              </Button>
            }
          />
        ))}
      </ul>
    </section>
  );
};

export const ClubMembersManager = ({ club }: { club: ClubDetailResponse }) => (
  <div className="flex flex-col gap-8">
    <MembersSection club={club} />
    <RequestsSection club={club} />
    <InviteSection club={club} />
  </div>
);
