import { ImageIcon, MessageCircleIcon } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { VisibilityBadge } from "@/components/features/ascents/VisibilityBadge";
import { CompanionsSummary } from "@/components/features/companions/CompanionsSummary";
import { ProfileAvatar } from "@/components/features/profile/ProfileAvatar";
import { KudosButton } from "@/components/features/social/KudosButton";
import type { Locale } from "@/i18n/config";
import { Link } from "@/i18n/navigation";
import type { FeedEntry } from "@/lib/feed/feedPage";
import type { KudoMode } from "@/lib/social/kudos";
import { formatAltitude, parseDateOnly } from "@/lib/format";

const thumbnailSize = 64;

export const feedEntryId = (ascentId: string): string => `feed-entry-${ascentId}`;

const Thumbnail = ({ url, alt }: { url: string | null; alt: string }) =>
  url ? (
    <Image
      src={url}
      alt={alt}
      width={thumbnailSize}
      height={thumbnailSize}
      className="size-16 shrink-0 rounded-md object-cover"
    />
  ) : (
    <span aria-hidden className="flex size-16 shrink-0 items-center justify-center rounded-md bg-muted">
      <ImageIcon className="size-6 text-muted-foreground" />
    </span>
  );

const AuthorLine = ({ entry, name }: { entry: FeedEntry; name: string }) =>
  entry.author ? (
    <Link
      href={`/climbers/${entry.author.slug}`}
      className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground hover:underline"
    >
      <ProfileAvatar displayName={name} avatarUrl={entry.author.avatarUrl} alt="" size="sm" />
      <span dir="auto" className="truncate">{name}</span>
    </Link>
  ) : (
    <span className="text-sm text-muted-foreground">{name}</span>
  );

export interface FeedItemProps {
  entry: FeedEntry;
  kudoMode?: KudoMode;
  signInNext?: string;
}

export const FeedItem = ({ entry, kudoMode = "member", signInNext }: FeedItemProps) => {
  const t = useTranslations("feed.item");
  const card = useTranslations("social.card");
  const units = useTranslations("units");
  const format = useFormatter();
  const locale = useLocale() as Locale;
  const { item } = entry;
  const name = entry.author?.displayName ?? card("unavailable");
  const date = parseDateOnly(item.ascentDate);
  const titleId = `${feedEntryId(item.ascentId)}-title`;

  return (
    <article
      id={feedEntryId(item.ascentId)}
      tabIndex={-1}
      aria-labelledby={titleId}
      className="flex min-w-0 gap-3 rounded-md border border-border bg-card p-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Thumbnail url={entry.thumbnailUrl} alt={t("thumbnailAlt", { name, peak: item.peakName })} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h2 id={titleId} className="text-start font-medium">
          <Link href={`/ascents/${item.ascentId}`} className="wrap-break-word hover:underline">
            {t("title", { name, peak: item.peakName })}
          </Link>
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {units("meters", { value: formatAltitude(locale, item.peakAltitudeMeters) })}
          {" · "}
          {date ? format.dateTime(date, { dateStyle: "long", timeZone: "UTC" }) : item.ascentDate}
        </p>
        {item.visibility === "Public" ? null : <VisibilityBadge value={item.visibility} />}
        <AuthorLine entry={entry} name={name} />
        <CompanionsSummary cards={entry.companions} />
        <div className="flex flex-wrap items-center gap-2">
          <KudosButton
            ascentId={item.ascentId}
            initial={{ count: item.kudosCount, hasKudoed: item.hasKudoed }}
            mode={kudoMode}
            signInNext={signInNext}
          />
          <Link
            href={`/ascents/${item.ascentId}#comments`}
            className="inline-flex min-h-11 items-center gap-1 px-1 text-sm text-muted-foreground hover:underline"
          >
            <MessageCircleIcon aria-hidden className="size-4" />
            {t("comments", { count: item.commentCount })}
          </Link>
        </div>
      </div>
    </article>
  );
};
