"use client";

import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/feedback/EmptyState";
import { Button } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";
import { feedPath, feedQueryKey, type FeedPageView } from "@/lib/feed/feedPage";
import { CursorFeed } from "./CursorFeed";

const EmptyFeed = () => {
  const t = useTranslations("feed.empty");

  return (
    <EmptyState
      title={t("title")}
      description={t("description")}
      action={
        <Button asChild variant="outline">
          <Link href="/climbers">{t("action")}</Link>
        </Button>
      }
    />
  );
};

export const FeedPage = ({ initialPage }: { initialPage: FeedPageView | null }) => (
  <CursorFeed queryKey={feedQueryKey} pathFor={feedPath} initialPage={initialPage} empty={<EmptyFeed />} />
);
