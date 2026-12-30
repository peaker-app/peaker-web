"use client";

import { BellIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { useUnreadNotifications } from "@/hooks/useUnreadNotifications";
import { Link } from "@/i18n/navigation";
import { badgeCount } from "@/lib/social/followRequests";

export const NotificationBell = () => {
  const t = useTranslations("notifications");
  const unread = useUnreadNotifications();

  return (
    <Button asChild variant="ghost" size="icon" className="relative">
      <Link href="/dashboard/notifications" aria-label={t("bell", { count: unread })}>
        <BellIcon aria-hidden />
        {unread > 0 ? (
          <span
            aria-hidden
            className="absolute -top-0.5 -end-0.5 min-w-5 rounded-full bg-primary px-1 text-center text-xs leading-5 font-medium text-primary-foreground tabular-nums"
          >
            {badgeCount(unread)}
          </span>
        ) : null}
      </Link>
    </Button>
  );
};
