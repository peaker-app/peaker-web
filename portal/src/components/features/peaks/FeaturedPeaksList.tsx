"use client";

import { LocateFixedIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { PeakCard } from "@/components/features/peaks/PeakCard";
import { Button } from "@/components/ui/Button";
import {
  hasGeolocationPermission,
  useCurrentPosition,
  type LocateStatus,
  type Origin,
} from "@/hooks/useCurrentPosition";
import { usePagedQuery } from "@/hooks/usePagedQuery";
import { Link } from "@/i18n/navigation";
import { endpoints } from "@/lib/api/endpoints";
import {
  featuredCount,
  featuredRadiusMeters,
  featuredSort,
} from "@/lib/peaks/featuredPeaks";
import type { NearbyPeakResponse, PeakListItemResponse } from "@/types/api";

type StatusKey =
  | "locating"
  | "locationUnavailable"
  | "nearbyEmpty"
  | "nearbyFailed";

interface NearbyOutcome {
  isFetching: boolean;
  isError: boolean;
  isEmpty: boolean;
}

const statusKey = (
  status: LocateStatus,
  nearby: NearbyOutcome,
): StatusKey | undefined => {
  if (status === "locating" || nearby.isFetching) {
    return "locating";
  }

  if (status === "denied" || status === "unsupported") {
    return "locationUnavailable";
  }

  if (nearby.isError) {
    return "nearbyFailed";
  }

  return nearby.isEmpty ? "nearbyEmpty" : undefined;
};

export interface FeaturedPeaksListProps {
  peaks: readonly PeakListItemResponse[];
}

export const FeaturedPeaksList = ({ peaks }: FeaturedPeaksListProps) => {
  const t = useTranslations("landing.featured");
  const { status, locate } = useCurrentPosition();
  const [origin, setOrigin] = useState<Origin | undefined>(undefined);

  useEffect(() => {
    let mounted = true;

    void hasGeolocationPermission().then((granted) => {
      if (granted && mounted) {
        locate(setOrigin);
      }
    });

    return () => {
      mounted = false;
    };
  }, [locate]);

  const nearby = usePagedQuery<NearbyPeakResponse>(
    ["peaks", "featured", origin?.latitude, origin?.longitude],
    endpoints.peaks.nearby,
    {
      page: 1,
      size: featuredCount,
      filters: {
        lat: origin?.latitude,
        lon: origin?.longitude,
        radius: featuredRadiusMeters,
        sort: featuredSort,
      },
      enabled: origin !== undefined,
    },
  );

  const nearbyPeaks = nearby.data?.items ?? [];
  const showingNearby = nearbyPeaks.length > 0;
  const message = statusKey(status, {
    isFetching: nearby.isFetching,
    isError: nearby.isError,
    isEmpty: nearby.isSuccess && !showingNearby,
  });

  return (
    <section className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-16">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl leading-relaxed font-semibold text-start">
          {showingNearby ? t("nearbyHeading") : t("heading")}
        </h2>
        {showingNearby ? null : (
          <Button
            variant="outline"
            onClick={() => locate(setOrigin)}
            disabled={message === "locating"}
            className="gap-2"
          >
            <LocateFixedIcon aria-hidden className="size-4" />
            {t("useMyArea")}
          </Button>
        )}
      </div>
      <p aria-live="polite" className="text-sm leading-relaxed text-muted-foreground">
        {message ? t(message) : ""}
      </p>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {(showingNearby ? nearbyPeaks : peaks).map((peak) => (
          <PeakCard key={peak.id} peak={peak} />
        ))}
      </ul>
      <Link href="/peaks" className="text-start font-medium hover:underline">
        {t("seeAll")}
      </Link>
    </section>
  );
};
