import { ChevronRightIcon, MountainIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import type { Locale } from "@/i18n/config";
import { Link } from "@/i18n/navigation";
import { formatAltitude, formatDistance, isEstimatedAltitude } from "@/lib/format";
import { peakThumbnail } from "@/lib/peakImage";
import { peakDisplayName } from "@/lib/peakName";
import type { AltitudeSource } from "@/types/api";

const thumbnailSize = 64;

export interface PeakCardItem {
  id: string;
  name: string;
  altitudeMeters: number;
  altitudeSource?: AltitudeSource;
  countryCode: string | null;
  region: string | null;
  imageUrl?: string | null;
  imageAuthor?: string | null;
  imageLicense?: string | null;
  distanceMeters?: number;
  ascentCount?: number;
}

export const placeLabel = (
  locale: Locale,
  countryCode: string | null,
  region: string | null,
): string | undefined => {
  const country = countryCode
    ? new Intl.DisplayNames([locale], { type: "region" }).of(countryCode)
    : undefined;

  return [region, country].filter(Boolean).join(", ") || undefined;
};

export const photoCredit = (
  peak: PeakCardItem,
  label: (key: "photo" | "unknownAuthor" | "source") => string,
): string | undefined =>
  peak.imageUrl
    ? [
        `${label("photo")}: ${peak.imageAuthor ?? label("unknownAuthor")}`,
        peak.imageLicense,
        label("source"),
      ]
        .filter(Boolean)
        .join(" · ")
    : undefined;

export const PeakCard = ({ peak }: { peak: PeakCardItem }) => {
  const t = useTranslations("peaks.card");
  const credit = useTranslations("peakDetail.photoCredit");
  const peaks = useTranslations("peaks");
  const units = useTranslations("units");
  const locale = useLocale() as Locale;

  const name = peakDisplayName(peak.name, (id) => peaks("unnamed", { id }));
  const altitude = formatAltitude(locale, peak.altitudeMeters);
  const estimated = isEstimatedAltitude(peak.altitudeSource);
  const place = placeLabel(locale, peak.countryCode, peak.region);
  const distance =
    peak.distanceMeters === undefined
      ? undefined
      : formatDistance(locale, peak.distanceMeters);

  return (
    <li className="relative flex min-w-0 items-center gap-3 rounded-md border border-border bg-card p-4 transition-colors hover:border-primary hover:bg-accent focus-within:ring-2 focus-within:ring-ring">
      {peak.imageUrl ? (
        <Image
          src={peakThumbnail(peak.imageUrl, thumbnailSize * 2)}
          alt=""
          title={photoCredit(peak, (key) => credit(key))}
          width={thumbnailSize}
          height={thumbnailSize}
          className="size-16 shrink-0 rounded-md object-cover"
        />
      ) : (
        <MountainIcon aria-hidden className="size-8 shrink-0 text-primary" />
      )}
      <div className="min-w-0 flex-1">
        <Link
          href={`/peaks/${peak.id}`}
          dir="auto"
          aria-label={t(estimated ? "accessibleNameEstimated" : "accessibleName", { name, altitude })}
          className="block wrap-break-word text-start font-medium after:absolute after:inset-0 hover:underline"
        >
          {name}
        </Link>
        <p className="wrap-break-word text-sm leading-relaxed text-muted-foreground">
          {t(estimated ? "altitudeEstimated" : "altitude", { value: altitude })}
          {place ? ` · ${place}` : ""}
        </p>
        {distance ? (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("distance", {
              value: units(distance.unit, { value: distance.value }),
            })}
          </p>
        ) : null}
        {peak.ascentCount === undefined ? null : (
          <p className="text-sm leading-relaxed font-medium text-primary">
            {t("ascents", { count: peak.ascentCount })}
          </p>
        )}
      </div>
      <ChevronRightIcon
        aria-hidden
        className="size-4 shrink-0 text-muted-foreground rtl:-scale-x-100"
      />
    </li>
  );
};
