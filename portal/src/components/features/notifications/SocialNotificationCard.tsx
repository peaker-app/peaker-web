"use client";

import {
  FlagIcon,
  MailIcon,
  MessageCircleIcon,
  TagIcon,
  ThumbsUpIcon,
  UserCheckIcon,
  UserPlusIcon,
  type LucideIcon,
} from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { ProfileAvatar } from "@/components/features/profile/ProfileAvatar";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { isUnread, socialNotificationHref, type SocialNotification, type SocialNotificationType } from "@/lib/notifications/inbox";
import type { ProfileCardResponse } from "@/types/api";

const icons: Record<SocialNotificationType, LucideIcon> = {
  FollowRequested: UserPlusIcon,
  NewFollower: UserPlusIcon,
  FollowAccepted: UserCheckIcon,
  KudoReceived: ThumbsUpIcon,
  CommentReceived: MessageCircleIcon,
  ClubJoinRequested: FlagIcon,
  ClubInvitation: MailIcon,
  CompanionTagged: TagIcon,
};

export interface SocialNotificationCardProps {
  entry: SocialNotification;
  actor: ProfileCardResponse | undefined;
  onOpen: (entry: SocialNotification) => void;
}

export const SocialNotificationCard = ({ entry, actor, onOpen }: SocialNotificationCardProps) => {
  const t = useTranslations("notifications");
  const card = useTranslations("social.card");
  const format = useFormatter();
  const name = actor?.displayName ?? card("unavailable");
  const href = socialNotificationHref(entry, actor?.slug);
  const message = t(`item.${entry.type}`, { name, peak: entry.peakName ?? "", club: entry.clubName ?? "" });
  const unread = isUnread(entry);
  const Icon = icons[entry.type];

  return (
    <article
      id={`notification-${entry.id}`}
      tabIndex={-1}
      className={cn(
        "relative flex min-w-0 items-center gap-3 rounded-md border bg-card p-4 outline-none focus-within:ring-2 focus-within:ring-ring",
        unread ? "border-primary bg-accent/40" : "border-border",
      )}
    >
      <ProfileAvatar displayName={name} avatarUrl={actor?.avatarUrl ?? null} alt="" size="sm" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        {href ? (
          <Link href={href} dir="auto" onClick={() => onOpen(entry)} className="wrap-break-word text-start font-medium outline-none after:absolute after:inset-0">
            {message}
          </Link>
        ) : (
          <span dir="auto" className="wrap-break-word text-start font-medium">{message}</span>
        )}
        <p className="text-sm leading-relaxed text-muted-foreground text-start">
          {format.dateTime(new Date(entry.createdAtUtc), { dateStyle: "medium", timeStyle: "short" })}
          {unread ? <span className="sr-only">{t("unread")}</span> : null}
        </p>
      </div>
      <Icon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
      {unread ? <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-primary" /> : null}
    </article>
  );
};
