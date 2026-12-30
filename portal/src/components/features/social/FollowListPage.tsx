import { ArrowLeftIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/feedback/EmptyState";
import { Link } from "@/i18n/navigation";
import { getSession } from "@/lib/auth/session";
import { loadClimberProfile } from "@/lib/social/climberProfile";
import {
  loadCards,
  loadFollowList,
  type FollowListTab,
} from "@/lib/social/followList";
import { toProfileCard } from "@/lib/social/profileAccess";
import { cn } from "@/lib/cn";
import type { FollowListItemResponse, ProfileCardResponse } from "@/types/api";
import { FollowListPagination } from "./FollowListPagination";
import { FollowListRowAction } from "./FollowListRowAction";
import { ProfileCard, ProfileCardFallback } from "./ProfileCard";

export interface FollowListPageProps {
  slug: string;
  tab: FollowListTab;
  page: number;
}

const tabs: readonly FollowListTab[] = ["followers", "following"];

const FollowListTabs = ({ slug, active }: { slug: string; active: FollowListTab }) => {
  const t = useTranslations("social.lists");

  return (
    <nav aria-label={t("tabsLabel")} className="flex gap-2 border-b border-border">
      {tabs.map((tab) => (
        <Link
          key={tab}
          href={`/climbers/${slug}/${tab}`}
          aria-current={tab === active ? "page" : undefined}
          className={cn(
            "-mb-px flex min-h-11 items-center border-b-2 px-3 text-sm",
            tab === active
              ? "border-primary font-medium"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {t(`tabs.${tab}`)}
        </Link>
      ))}
    </nav>
  );
};

interface FollowRowsProps {
  items: readonly FollowListItemResponse[];
  cards: Map<string, ProfileCardResponse> | undefined;
  ownerAction: "removeFollower" | "unfollow" | undefined;
}

const FollowRows = ({ items, cards, ownerAction }: FollowRowsProps) => (
  <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
    {items.map((item) => {
      const card = cards?.get(item.userId);

      if (!card) {
        return cards ? null : <ProfileCardFallback key={item.userId} />;
      }

      const action = ownerAction ? (
        <FollowListRowAction
          action={ownerAction}
          userId={card.userId}
          displayName={card.displayName}
        />
      ) : undefined;

      return <ProfileCard key={item.userId} card={card} actions={action} />;
    })}
  </ul>
);

export const FollowListPage = async ({ slug, tab, page }: FollowListPageProps) => {
  const profile = await loadClimberProfile(slug, "viewer");
  const list = profile ? await loadFollowList(tab, profile.userId, page) : undefined;

  if (!profile || !list) {
    notFound();
  }

  const t = await getTranslations("social.lists");
  const [cards, session] = await Promise.all([
    loadCards(list.items.map((item) => item.userId)),
    getSession(),
  ]);
  const isOwner = session?.userId === profile.userId;
  const ownerAction = tab === "followers" ? "removeFollower" : "unfollow";

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8">
      <h1 className="sr-only">{t(`heading.${tab}`, { name: profile.displayName })}</h1>
      <Link
        href={`/climbers/${slug}`}
        className="flex items-center gap-2 text-sm text-muted-foreground hover:underline"
      >
        <ArrowLeftIcon aria-hidden className="size-4 rtl:-scale-x-100" />
        {t("back", { name: profile.displayName })}
      </Link>
      <ul>
        <ProfileCard card={toProfileCard(profile)} />
      </ul>
      <FollowListTabs slug={slug} active={tab} />
      <p aria-live="polite" className="text-sm leading-relaxed text-destructive empty:hidden">
        {cards ? "" : t("cardsUnavailable")}
      </p>
      {list.items.length === 0 ? (
        <EmptyState title={t(`empty.${tab}`)} />
      ) : (
        <FollowRows items={list.items} cards={cards} ownerAction={isOwner ? ownerAction : undefined} />
      )}
      <FollowListPagination page={page} totalPages={list.totalPages} path={`/climbers/${slug}/${tab}`} />
    </div>
  );
};
