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
import { ClubTabs } from "./ClubTabs";
import { JoinClubButton } from "./JoinClubButton";

export interface ClubViewProps {
  club: ClubDetailResponse;
  viewerId?: string;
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

const ClubStatsLine = ({ club }: { club: ClubDetailResponse }) => {
  const t = useTranslations("clubs.stats");

  return (
    <p className="text-sm text-muted-foreground">
      {t("peaks", { count: club.distinctPeaks })}
      {" · "}
      {t("ascents", { count: club.totalAscents })}
    </p>
  );
};

const ClubHeader = ({ club, viewerId }: ClubViewProps) => {
  const signedIn = viewerId !== undefined;
  const t = useTranslations("clubs");
  const report = useTranslations("moderation.report");

  return (
    <header className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        <ProfileAvatar displayName={club.name} avatarUrl={club.avatarUrl} alt={t("detail.avatarAlt", { name: club.name })} />
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-3xl leading-relaxed font-semibold text-start wrap-break-word"><bdi>{club.name}</bdi></h1>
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
          {club.isCardOnly ? null : <ClubStatsLine club={club} />}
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

export const ClubView = ({ club, viewerId }: ClubViewProps) => {
  const t = useTranslations("clubs.detail");

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8">
      <ClubHeader club={club} viewerId={viewerId} />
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
            <p dir="auto" className="w-fit max-w-prose leading-relaxed whitespace-pre-wrap text-start">{club.description}</p>
          ) : null}
          <ClubTabs club={club} viewerId={viewerId} />
        </>
      )}
    </div>
  );
};
