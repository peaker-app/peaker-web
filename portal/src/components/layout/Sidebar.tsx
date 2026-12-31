"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ActivityIcon,
  BellIcon,
  FlagIcon,
  InboxIcon,
  ListChecksIcon,
  MountainIcon,
  NewspaperIcon,
  SettingsIcon,
  ShieldCheckIcon,
  TrophyIcon,
  UserIcon,
  UserRoundSearchIcon,
  UserXIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { ComponentType } from "react";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { useUnreadNotifications } from "@/hooks/useUnreadNotifications";
import { usePathname } from "@/i18n/navigation";
import { apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { cn } from "@/lib/cn";
import { CountBadge } from "./CountBadge";
import { NavItem } from "./NavItem";
import { pendingRequestsCountKey } from "@/lib/social/followRequests";
import type {
  FollowListItemResponse,
  PagedResponse,
  ProfileResponse,
} from "@/types/api";

interface SidebarItem {
  href: string;
  labelKey:
    | "feed"
    | "dashboard"
    | "myAscents"
    | "collections"
    | "requests"
    | "clubs"
    | "notifications"
    | "profile"
    | "publicProfile"
    | "account"
    | "blocked"
    | "challenges"
    | "adminChallenges";
  Icon: ComponentType<{ className?: string }>;
}

const feedHref = "/dashboard/feed";

const sections = (publicProfileHref: string | undefined, isAdmin: boolean): readonly SidebarItem[] => [
  { href: feedHref, labelKey: "feed", Icon: NewspaperIcon },
  { href: "/dashboard", labelKey: "dashboard", Icon: ActivityIcon },
  { href: "/dashboard/ascents", labelKey: "myAscents", Icon: MountainIcon },
  {
    href: "/dashboard/collections",
    labelKey: "collections",
    Icon: ListChecksIcon,
  },
  { href: "/dashboard/requests", labelKey: "requests", Icon: InboxIcon },
  { href: "/dashboard/clubs", labelKey: "clubs", Icon: FlagIcon },
  { href: "/dashboard/challenges", labelKey: "challenges", Icon: TrophyIcon },
  {
    href: "/dashboard/notifications",
    labelKey: "notifications",
    Icon: BellIcon,
  },
  {
    href: "/dashboard/settings/profile",
    labelKey: "profile",
    Icon: UserIcon,
  },
  ...(publicProfileHref
    ? ([
        {
          href: publicProfileHref,
          labelKey: "publicProfile",
          Icon: UserRoundSearchIcon,
        },
      ] as const)
    : []),
  {
    href: "/dashboard/settings/account",
    labelKey: "account",
    Icon: SettingsIcon,
  },
  {
    href: "/dashboard/settings/blocked",
    labelKey: "blocked",
    Icon: UserXIcon,
  },
  ...(isAdmin
    ? ([{ href: "/dashboard/admin/challenges", labelKey: "adminChallenges", Icon: ShieldCheckIcon }] as const)
    : []),
];

const isActive = (pathname: string, href: string): boolean => {
  if (href === feedHref) {
    return pathname === "/" || pathname.startsWith(feedHref);
  }

  return href === "/dashboard" ? pathname === href : pathname.startsWith(href);
};

const usePublicProfileHref = (): string | undefined => {
  const { data } = useQuery({
    queryKey: ["profile", "me"],
    queryFn: () => apiFetch<ProfileResponse>(endpoints.profiles.me),
    retry: shouldRetry,
  });

  return data ? `/climbers/${data.slug}` : undefined;
};

const usePendingRequestsCount = (): number => {
  const { data } = useQuery({
    queryKey: pendingRequestsCountKey,
    queryFn: () =>
      apiFetch<PagedResponse<FollowListItemResponse>>(
        `${endpoints.social.followRequests}?page=1&size=1`,
      ),
    refetchOnWindowFocus: true,
    retry: shouldRetry,
  });

  return data?.totalCount ?? 0;
};

const SectionBadge = ({ labelKey, requests, unread }: { labelKey: string; requests: number; unread: number }) => {
  const t = useTranslations("nav");

  if (labelKey === "requests") {
    return <CountBadge className="ms-auto" count={requests} label={t("pendingRequests", { count: requests })} />;
  }

  return labelKey === "notifications" ? (
    <CountBadge className="ms-auto" count={unread} label={t("unreadNotifications", { count: unread })} />
  ) : null;
};

export interface SidebarProps {
  className?: string;
  isAdmin?: boolean;
  labelledBy?: string;
  onNavigate?: () => void;
}

export const Sidebar = ({ className, isAdmin = false, labelledBy, onNavigate }: SidebarProps) => {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const publicProfileHref = usePublicProfileHref();
  const pendingRequests = usePendingRequestsCount();
  const unreadNotifications = useUnreadNotifications();

  return (
    <nav aria-label={labelledBy ? undefined : t("label")} aria-labelledby={labelledBy} className={cn("flex flex-col gap-1", className)}>
      {sections(publicProfileHref, isAdmin).map(({ href, labelKey, Icon }) => {
        const active = labelKey !== "publicProfile" && isActive(pathname, href);

        return (
          <NavItem
            key={href}
            href={href}
            label={t(labelKey)}
            Icon={Icon}
            active={active}
            badge={<SectionBadge labelKey={labelKey} requests={pendingRequests} unread={unreadNotifications} />}
            onNavigate={onNavigate}
          />
        );
      })}
    </nav>
  );
};
