import "server-only";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { endpoints } from "@/lib/api/endpoints";
import { serverFetch } from "@/lib/api/server";
import { alternatesFor, noIndex } from "@/lib/seo";
import {
  anonymousRevalidateSeconds,
  fetchOptionsFor,
  isNotFound,
  type ClimberAudience,
} from "@/lib/social/climberProfile";
import type { KudoSummary } from "@/lib/social/kudos";
import type {
  AscentResponse,
  KudosResponse,
  PeakDetailResponse,
  PublicProfileResponse,
} from "@/types/api";

export interface PublicAscentData {
  ascent: AscentResponse;
  author: PublicProfileResponse | undefined;
  peak: PeakDetailResponse | undefined;
  kudos: KudoSummary | null;
}

export const loadPublicAscent = async (
  id: string,
  audience: ClimberAudience,
): Promise<AscentResponse | undefined> => {
  try {
    return await serverFetch<AscentResponse>(endpoints.ascents.byId(id), fetchOptionsFor(audience));
  } catch (error) {
    if (isNotFound(error)) {
      return undefined;
    }

    throw error;
  }
};

export const loadAscentAuthor = async (
  userId: string,
  audience: ClimberAudience,
): Promise<PublicProfileResponse | undefined> => {
  try {
    return await serverFetch<PublicProfileResponse>(
      endpoints.profiles.byUserId(userId),
      fetchOptionsFor(audience),
    );
  } catch {
    return undefined;
  }
};

const loadAscentPeak = async (id: string): Promise<PeakDetailResponse | undefined> => {
  try {
    return await serverFetch<PeakDetailResponse>(endpoints.peaks.byId(id), {
      revalidate: anonymousRevalidateSeconds,
    });
  } catch {
    return undefined;
  }
};

export const loadKudoSummary = async (
  ascentId: string,
  audience: ClimberAudience,
): Promise<KudoSummary | null> => {
  try {
    const kudos = await serverFetch<KudosResponse>(
      `${endpoints.social.kudos(ascentId)}?page=1&size=1`,
      fetchOptionsFor(audience),
    );

    return { count: kudos.count, hasKudoed: kudos.hasKudoed };
  } catch {
    return null;
  }
};

export const loadPublicAscentData = async (
  id: string,
  audience: ClimberAudience,
): Promise<PublicAscentData | undefined> => {
  const ascent = await loadPublicAscent(id, audience);

  if (!ascent) {
    return undefined;
  }

  const [author, peak, kudos] = await Promise.all([
    loadAscentAuthor(ascent.userId, audience),
    loadAscentPeak(ascent.peakId),
    loadKudoSummary(ascent.id, audience),
  ]);

  return { ascent, author, peak, kudos };
};

export const publicAscentMetadata = async (
  locale: Locale,
  id: string,
  audience: ClimberAudience,
): Promise<Metadata> => {
  const ascent = await loadPublicAscent(id, audience);

  if (!ascent) {
    return { robots: noIndex() };
  }

  const author = await loadAscentAuthor(ascent.userId, audience);
  const t = await getTranslations({ locale, namespace: "ascents.public" });
  const title = t("metaTitle", { peak: ascent.peakName, climber: author?.displayName ?? "" });
  const firstPhoto = ascent.photos[0];

  return {
    title,
    alternates: alternatesFor(locale, `/ascents/${id}`),
    openGraph: {
      title,
      type: "article",
      ...(firstPhoto ? { images: [{ url: firstPhoto.secureUrl }] } : {}),
    },
    ...(audience === "viewer" ? { robots: noIndex() } : {}),
  };
};
