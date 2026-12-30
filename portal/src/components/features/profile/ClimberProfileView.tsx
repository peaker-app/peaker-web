import { LockIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { ProfileBadges } from "@/components/features/challenges/ProfileBadges";
import { HiddenContentBanner } from "@/components/features/moderation/HiddenContentBanner";
import { BlockedProfileNotice } from "@/components/features/social/BlockedProfileNotice";
import { FollowButton } from "@/components/features/social/FollowButton";
import { FollowCounts } from "@/components/features/social/FollowCounts";
import { FollowSignInLink } from "@/components/features/social/FollowSignInLink";
import { ProfileActionsMenu } from "@/components/features/social/ProfileActionsMenu";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import type { ClimberAudience } from "@/lib/social/climberProfile";
import type {
  ProfileStatsResponse,
  PublicProfileResponse,
  RelationshipSummaryResponse,
} from "@/types/api";
import { ProfileAscentTabs } from "./ProfileAscentTabs";
import { ProfileHeader } from "./ProfileHeader";
import { PublicAscentsList } from "./PublicAscentsList";
import { StatsGrid } from "./StatsGrid";

export interface ClimberProfileViewProps {
  profile: PublicProfileResponse;
  summary: RelationshipSummaryResponse | undefined;
  audience: ClimberAudience;
}

const FollowAction = ({
  profile,
  summary,
  audience,
}: ClimberProfileViewProps) => {
  const t = useTranslations("social.follow");

  if (audience === "anonymous") {
    return <FollowSignInLink slug={profile.slug} visibility={profile.visibility} />;
  }

  if (!summary?.relationship) {
    return null;
  }

  return (
    <div className="flex flex-col items-center gap-2 md:items-end">
      <div className="flex items-start gap-2">
        <FollowButton
          userId={profile.userId}
          displayName={profile.displayName}
          visibility={profile.visibility}
          relationship={summary.relationship}
        />
        <ProfileActionsMenu
          userId={profile.userId}
          displayName={profile.displayName}
          relationship={summary.relationship}
        />
      </div>
      {summary.relationship === "FollowsYou" ? (
        <Badge variant="neutral">{t("followsYou")}</Badge>
      ) : null}
    </div>
  );
};

const ClosedProfileNotice = () => {
  const t = useTranslations("profile.closed");

  return (
    <Alert>
      <LockIcon aria-hidden />
      <div className="flex flex-col gap-1">
        <AlertTitle>{t("title")}</AlertTitle>
        <AlertDescription>{t("description")}</AlertDescription>
      </div>
    </Alert>
  );
};

const AscentsSkeleton = () => (
  <ul className="flex flex-col gap-3">
    {Array.from({ length: 5 }, (_, index) => (
      <li key={index}>
        <Skeleton className="h-24 w-full" />
      </li>
    ))}
  </ul>
);

const FullProfileSections = ({
  profile,
  stats,
  audience,
}: {
  profile: PublicProfileResponse;
  stats: ProfileStatsResponse;
  audience: ClimberAudience;
}) => {
  const t = useTranslations("profile.public");
  const statsT = useTranslations("stats");

  return (
    <>
      <StatsGrid stats={stats} note={statsT("publicOnly")} />
      <ProfileBadges userId={profile.userId} />
      <section className="flex flex-col gap-4">
        <h2 className="text-lg leading-relaxed font-semibold text-start">
          {t("ascentsHeading")}
        </h2>
        <ProfileAscentTabs
          userId={profile.userId}
          ascents={
            <Suspense fallback={<AscentsSkeleton />}>
              <PublicAscentsList userId={profile.userId} audience={audience} />
            </Suspense>
          }
        />
      </section>
    </>
  );
};

export const ClimberProfileView = (props: ClimberProfileViewProps) => {
  const { profile, summary, audience } = props;

  if (profile.blockedByViewer) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8">
        <ProfileHeader profile={profile} />
        <BlockedProfileNotice userId={profile.userId} displayName={profile.displayName} />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8">
      <div className="flex flex-col items-center gap-4 md:flex-row md:items-start md:justify-between">
        <ProfileHeader profile={profile} />
        <FollowAction {...props} />
      </div>
      {profile.moderationStatus === "Hidden" ? <HiddenContentBanner kind="profile" /> : null}
      {summary ? (
        <FollowCounts
          slug={profile.slug}
          followersCount={summary.followersCount}
          followingCount={summary.followingCount}
          linkable={profile.stats !== null}
        />
      ) : null}
      {profile.stats ? (
        <FullProfileSections
          profile={profile}
          stats={profile.stats}
          audience={audience}
        />
      ) : (
        <ClosedProfileNotice />
      )}
    </div>
  );
};
