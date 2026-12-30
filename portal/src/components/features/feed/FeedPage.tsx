"use client";

import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/feedback/EmptyState";
import { FollowSuggestions } from "@/components/features/social/FollowSuggestions";
import { Button } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";
import { feedPath, feedQueryKey, type FeedPageView } from "@/lib/feed/feedPage";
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

export const FeedPage = ({ initialPage }: { initialPage: FeedPageView | null }) => (
  <CursorFeed queryKey={feedQueryKey} pathFor={feedPath} initialPage={initialPage} empty={<EmptyFeed />} />
);
