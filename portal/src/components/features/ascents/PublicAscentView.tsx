import { getFormatter, getTranslations } from "next-intl/server";
import { ConditionsSummary } from "@/components/features/ascents/ConditionsSummary";
import { PhotoGallery } from "@/components/features/ascents/PhotoGallery";
import { VisibilityBadge } from "@/components/features/ascents/VisibilityBadge";
import {
  PeakLinkCard,
  peakCardFromAscent,
} from "@/components/features/peaks/PeakLinkCard";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import type { Locale } from "@/i18n/config";
import { Link } from "@/i18n/navigation";
import { CommentThread } from "@/components/features/comments/CommentThread";
import { CompanionTags } from "@/components/features/companions/CompanionTags";
import { HiddenContentBanner } from "@/components/features/moderation/HiddenContentBanner";
import { ReportButton } from "@/components/features/moderation/ReportButton";
import { KudosButton } from "@/components/features/social/KudosButton";
import type { PublicAscentData } from "@/lib/ascents/publicAscent";
import type { KudoMode } from "@/lib/social/kudos";
import { formatAltitude, parseDateOnly } from "@/lib/format";
import type { AscentResponse } from "@/types/api";

interface PublicAscentViewProps extends PublicAscentData {
  locale: Locale;
  kudoMode: KudoMode;
  viewerId?: string;
}

const AscentNotesColumn = async ({ ascent, viewerId }: { ascent: AscentResponse; viewerId?: string }) => {
  const notes = await getTranslations("ascents.notes");

  return (
    <div className="flex flex-col gap-6">
      <CompanionTags ascentId={ascent.id} companionIds={ascent.companionIds} viewerId={viewerId} />

      {ascent.routeNotes ? (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg leading-relaxed font-semibold text-start">
            {notes("routeHeading")}
          </h2>
          <p dir="auto" className="w-fit max-w-prose leading-relaxed whitespace-pre-wrap text-start">
            {ascent.routeNotes}
          </p>
        </section>
      ) : null}

      {ascent.companions ? (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg leading-relaxed font-semibold text-start">
            {notes("companionsHeading")}
          </h2>
          <p dir="auto" className="w-fit max-w-prose leading-relaxed text-start">
            {ascent.companions}
          </p>
        </section>
      ) : null}
    </div>
  );
};

export const PublicAscentView = async ({
  ascent,
  author,
  peak,
  kudos,
  locale,
  kudoMode,
  viewerId,
}: PublicAscentViewProps) => {
  const t = await getTranslations("ascents.public");
  const report = await getTranslations("moderation.report");
  const reportable = kudoMode === "member";
  const header = await getTranslations("ascents.header");
  const units = await getTranslations("units");
  const format = await getFormatter();
  const date = parseDateOnly(ascent.ascentDate);
  const readableDate = date ? format.dateTime(date, { dateStyle: "long", timeZone: "UTC" }) : ascent.ascentDate;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8">
      <Breadcrumb steps={[{ label: t("breadcrumb") }, { label: ascent.peakName }]} />

      <header className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl leading-relaxed font-semibold text-start">{ascent.peakName}</h1>
          {ascent.visibility === "Public" ? null : <VisibilityBadge value={ascent.visibility} />}
        </div>
        <p className="leading-relaxed text-muted-foreground text-start">
          {units("meters", { value: formatAltitude(locale, ascent.peakAltitudeMeters) })}
          {" · "}
          {header("date", { date: readableDate })}
        </p>
        {author ? (
          <Link href={`/climbers/${author.slug}`} className="text-start font-medium hover:underline">
            {t("byClimber", { name: author.displayName })}
          </Link>
        ) : null}
      </header>

      {ascent.moderationStatus === "Hidden" ? <HiddenContentBanner kind="ascent" /> : null}

      <PhotoGallery
        photos={ascent.photos}
        peakName={ascent.peakName}
        reportableAscentId={reportable ? ascent.id : undefined}
      />

      {kudos || reportable ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {kudos ? (
            <KudosButton
              ascentId={ascent.id}
              initial={kudos}
              mode={kudoMode}
              signInNext={`/ascents/${ascent.id}`}
            />
          ) : null}
          {reportable ? (
            <ReportButton target={{ type: "Ascent", id: ascent.id }} label={report("ascentTrigger")} />
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2">
        <AscentNotesColumn ascent={ascent} viewerId={viewerId} />
        <div className="flex flex-col gap-6">
          <PeakLinkCard peak={peakCardFromAscent(ascent, peak)} />
          <ConditionsSummary conditions={ascent.conditions} />
        </div>
      </div>

      <CommentThread
        ascentId={ascent.id}
        mode={kudoMode === "anonymous" ? "anonymous" : "member"}
        signInNext={`/ascents/${ascent.id}`}
      />
    </div>
  );
};
