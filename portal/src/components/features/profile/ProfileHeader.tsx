import { LockIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/Badge";
import type { Locale } from "@/i18n/config";
import { countryName } from "@/lib/countries";
import { isFullProfile } from "@/lib/social/profileAccess";
import type { PublicProfileResponse } from "@/types/api";
import { ProfileAvatar } from "./ProfileAvatar";

export const ProfileHeader = ({
  profile,
}: {
  profile: PublicProfileResponse;
}) => {
  const t = useTranslations("profile.header");
  const locale = useLocale() as Locale;
  const full = isFullProfile(profile);

  return (
    <header className="flex flex-col items-center gap-4 text-center md:flex-row md:text-start">
      <ProfileAvatar
        displayName={profile.displayName}
        avatarUrl={profile.avatarUrl}
        alt={t("avatarAlt", { name: profile.displayName })}
      />
      <div className="flex min-w-0 flex-col items-center gap-1 md:items-start">
        <h1 className="text-3xl leading-relaxed font-semibold">
          {profile.displayName}
        </h1>
        {profile.visibility === "Private" ? (
          <Badge variant="outline">
            <LockIcon aria-hidden className="size-3" />
            {t("private")}
          </Badge>
        ) : null}
        {profile.countryCode ? (
          <p className="leading-relaxed text-muted-foreground">
            {countryName(locale, profile.countryCode)}
          </p>
        ) : null}
        {full ? (
          <p
            dir="auto"
            className="max-w-prose leading-relaxed text-muted-foreground"
          >
            {profile.bio ?? t("noBio")}
          </p>
        ) : null}
      </div>
    </header>
  );
};
