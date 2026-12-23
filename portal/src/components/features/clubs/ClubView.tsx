import { LockIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { HiddenContentBanner } from "@/components/features/moderation/HiddenContentBanner";
import { ReportButton } from "@/components/features/moderation/ReportButton";
import { ProfileAvatar } from "@/components/features/profile/ProfileAvatar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";
import { canManage } from "@/lib/clubs/clubs";
import type { ClubDetailResponse } from "@/types/api";
import { ClubMembersList } from "./ClubMembersList";
import { JoinClubButton } from "./JoinClubButton";

export interface ClubViewProps {
  club: ClubDetailResponse;
  signedIn: boolean;
}

const ManagerLinks = ({ club }: { club: ClubDetailResponse }) => {
  const t = useTranslations("clubs.detail");

  return (
    <div className="flex flex-wrap gap-2">
      <Button asChild variant="outline" size="sm">
        <Link href={`/dashboard/clubs/${club.slug}/members`}>{t("manage")}</Link>
      </Button>
      <Button asChild variant="outline" size="sm">
        <Link href={`/dashboard/clubs/${club.slug}/edit`}>{t("edit")}</Link>
      </Button>
    </div>
  );
};

const ClubHeader = ({ club, signedIn }: ClubViewProps) => {
  const t = useTranslations("clubs");
  const report = useTranslations("moderation.report");

  return (
    <header className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        <ProfileAvatar displayName={club.name} avatarUrl={club.avatarUrl} alt={t("detail.avatarAlt", { name: club.name })} />
        <div className="flex min-w-0 flex-col gap-1">
          <h1 dir="auto" className="text-3xl leading-relaxed font-semibold text-start wrap-break-word">{club.name}</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>{t("card.members", { count: club.memberCount })}</span>
            {club.visibility === "Private" ? (
              <Badge variant="outline">
                <LockIcon aria-hidden className="size-3" />
                {t("card.private")}
              </Badge>
            ) : null}
            <Badge variant="neutral">{t(`card.policy.${club.joinPolicy}`)}</Badge>
            {club.myRole ? <Badge variant="primary">{t(`roles.${club.myRole}`)}</Badge> : null}
          </div>
        </div>
      </div>
      <div className="flex flex-col items-start gap-2 md:items-end">
        <JoinClubButton club={club} signedIn={signedIn} />
        {canManage(club.myRole) ? <ManagerLinks club={club} /> : null}
        {signedIn && club.myRole !== "Owner" ? (
          <ReportButton target={{ type: "Club", id: club.id }} label={report("clubTrigger")} />
        ) : null}
      </div>
    </header>
  );
};

export const ClubView = ({ club, signedIn }: ClubViewProps) => {
  const t = useTranslations("clubs.detail");

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8">
      <ClubHeader club={club} signedIn={signedIn} />
      {club.isHidden ? <HiddenContentBanner kind="club" /> : null}
      {club.isCardOnly ? (
        <Alert>
          <LockIcon aria-hidden />
          <div className="flex flex-col gap-1">
            <AlertTitle>{t("cardOnlyTitle")}</AlertTitle>
            <AlertDescription>{t("cardOnlyDescription")}</AlertDescription>
          </div>
        </Alert>
      ) : (
        <>
          {club.description ? (
            <p dir="auto" className="max-w-prose leading-relaxed whitespace-pre-wrap text-start">{club.description}</p>
          ) : null}
          <section aria-labelledby="club-members-heading" className="flex flex-col gap-3">
            <h2 id="club-members-heading" className="text-lg leading-relaxed font-semibold text-start">{t("membersHeading")}</h2>
            <ClubMembersList clubId={club.id} />
          </section>
        </>
      )}
    </div>
  );
};
