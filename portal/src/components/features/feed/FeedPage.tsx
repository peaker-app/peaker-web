"use client";

import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/feedback/EmptyState";
import { FollowSuggestions } from "@/components/features/social/FollowSuggestions";
import { Button } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";
import { feedPath, feedQueryKey, type FeedEntry, type FeedPageView } from "@/lib/feed/feedPage";
import { kudoModeFor } from "@/lib/social/kudos";
import { CursorFeed } from "./CursorFeed";

const EmptyFeed = () => {
  const t = useTranslations("feed.empty");

  return (
    <div className="flex flex-col gap-8">
      <EmptyState
        title={t("title")}
        description={t("description")}
        action={
          <Button asChild variant="outline">
            <Link href="/climbers">{t("action")}</Link>
          </Button>
        }
      />
      <FollowSuggestions />
    </div>
  );
};

const onlyMine = (entries: readonly FeedEntry[], viewerId: string | undefined): boolean =>
  entries.length > 0 && entries.every((entry) => entry.item.userId === viewerId);

export interface FeedPageProps {
  initialPage: FeedPageView | null;
  viewerId?: string;
}

export const FeedPage = ({ initialPage, viewerId }: FeedPageProps) => (
  <CursorFeed
    queryKey={feedQueryKey}
    pathFor={feedPath}
    initialPage={initialPage}
    empty={<EmptyFeed />}
    kudoModeFor={viewerId ? (entry) => kudoModeFor(entry.item.userId, viewerId) : undefined}
    renderFooter={(entries) =>
      onlyMine(entries, viewerId) ? (
        <div className="pt-4 empty:hidden">
          <FollowSuggestions />
        </div>
      ) : null
    }
  />
);
