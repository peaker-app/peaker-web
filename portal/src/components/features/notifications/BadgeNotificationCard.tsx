"use client";

import { MedalIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { useChallengeTitle } from "@/lib/challenges/useChallengeTitle";
import { isUnread, type BadgeEntry } from "@/lib/notifications/inbox";

export interface BadgeNotificationCardProps {
  entry: BadgeEntry;
  onOpen: (entry: BadgeEntry) => void;
}

export const BadgeNotificationCard = ({ entry, onOpen }: BadgeNotificationCardProps) => {
  const t = useTranslations("notifications");
  const format = useFormatter();
  const title = useChallengeTitle();
  const unread = isUnread(entry);

  return (
    <article
      id={`notification-${entry.id}`}
      tabIndex={-1}
      className={cn(
        "relative flex min-w-0 items-center gap-3 rounded-md border bg-card p-4 outline-none focus-within:ring-2 focus-within:ring-ring",
        unread ? "border-primary bg-accent/40" : "border-border",
      )}
    >
      <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
        <MedalIcon className="size-5 text-primary" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <Link
          href="/dashboard/challenges"
          dir="auto"
          onClick={() => onOpen(entry)}
          className="wrap-break-word text-start font-medium outline-none after:absolute after:inset-0"
        >
          {t("item.ChallengeCompleted", { title: title(entry.challenge) })}
        </Link>
        <p className="text-sm leading-relaxed text-muted-foreground text-start">
          {format.dateTime(new Date(entry.createdAtUtc), { dateStyle: "medium", timeStyle: "short" })}
          {unread ? <span className="sr-only">{t("unread")}</span> : null}
        </p>
      </div>
      {unread ? <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-primary" /> : null}
    </article>
  );
};
