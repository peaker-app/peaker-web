import { LockIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { HiddenBadge } from "@/components/features/moderation/HiddenBadge";
import { ProfileAvatar } from "@/components/features/profile/ProfileAvatar";
import { Badge } from "@/components/ui/Badge";
import { Link } from "@/i18n/navigation";
import { clubHref } from "@/lib/clubs/clubs";
import type { ClubCardResponse } from "@/types/api";

export interface ClubCardProps {
  club: ClubCardResponse;
  meta?: ReactNode;
  actions?: ReactNode;
}

export const ClubCard = ({ club, meta, actions }: ClubCardProps) => {
  const t = useTranslations("clubs.card");

  return (
    <li className="relative flex min-w-0 flex-col gap-3 rounded-md border border-border bg-card p-4 hover:border-primary focus-within:ring-2 focus-within:ring-ring sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <ProfileAvatar displayName={club.name} avatarUrl={club.avatarUrl} alt="" size="sm" />
        <div className="flex min-w-0 flex-col gap-1">
          <Link
            href={clubHref(club)}
            dir="auto"
            className="wrap-break-word text-start font-medium outline-none after:absolute after:inset-0"
          >
            {club.name}
          </Link>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>{t("members", { count: club.memberCount })}</span>
            {club.visibility === "Private" ? (
              <Badge variant="outline">
                <LockIcon aria-hidden className="size-3" />
                {t("private")}
              </Badge>
            ) : null}
            <Badge variant="neutral">{t(`policy.${club.joinPolicy}`)}</Badge>
            {club.isHidden ? <HiddenBadge /> : null}
            {meta}
          </div>
        </div>
      </div>
      {actions ? <div className="relative z-10 flex flex-wrap gap-2">{actions}</div> : null}
    </li>
  );
};
