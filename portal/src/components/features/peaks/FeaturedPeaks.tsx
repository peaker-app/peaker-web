import { getLocale } from "next-intl/server";
import { FeaturedPeaksList } from "@/components/features/peaks/FeaturedPeaksList";
import type { Locale } from "@/i18n/config";
import { endpoints } from "@/lib/api/endpoints";
import { serverFetch } from "@/lib/api/server";
import { featuredPeaksPath } from "@/lib/peaks/featuredPeaks";
import type { PagedResponse, PeakListItemResponse } from "@/types/api";

const featuredRevalidateSeconds = 3600;

const loadFeatured = async (locale: Locale): Promise<PeakListItemResponse[]> => {
  try {
    const page = await serverFetch<PagedResponse<PeakListItemResponse>>(
      featuredPeaksPath(locale, endpoints.peaks.list),
      { revalidate: featuredRevalidateSeconds },
    );

    return page.items;
  } catch {
    return [];
  }
};

export const FeaturedPeaks = async () => {
  const locale = (await getLocale()) as Locale;
  const peaks = await loadFeatured(locale);

  return peaks.length === 0 ? null : <FeaturedPeaksList peaks={peaks} />;
};
