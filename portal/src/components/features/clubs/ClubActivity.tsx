"use client";

import { useTranslations } from "next-intl";
import { CursorFeed } from "@/components/features/feed/CursorFeed";
import { EmptyState } from "@/components/feedback/EmptyState";
import { clubActivityKey, clubActivityPath } from "@/lib/clubs/clubs";
import type { FeedEntry } from "@/lib/feed/feedPage";
import { kudoModeFor } from "@/lib/social/kudos";

export interface ClubActivityProps {
  clubId: string;
  slug: string;
  viewerId?: string;
}

export const ClubActivity = ({ clubId, slug, viewerId }: ClubActivityProps) => {
  const t = useTranslations("clubs.activity");

  return (
    <CursorFeed
      queryKey={clubActivityKey(clubId)}
      pathFor={(cursor) => clubActivityPath(clubId, cursor)}
      empty={<EmptyState title={t("empty")} description={t("emptyHint")} />}
      kudoModeFor={(entry: FeedEntry) => kudoModeFor(entry.item.userId, viewerId)}
      signInNext={`/clubs/${slug}`}
    />
  );
};
