import "server-only";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { endpoints } from "@/lib/api/endpoints";
import { serverFetch } from "@/lib/api/server";
import { alternatesFor, noIndex, siteUrl } from "@/lib/seo";
import { fetchOptionsFor, isNotFound, type ClimberAudience } from "@/lib/social/climberProfile";
import type { ClubDetailResponse } from "@/types/api";

export const loadClub = async (slug: string, audience: ClimberAudience): Promise<ClubDetailResponse | undefined> => {
  try {
    return await serverFetch<ClubDetailResponse>(endpoints.social.clubBySlug(slug), fetchOptionsFor(audience));
  } catch (error) {
    if (isNotFound(error)) {
      return undefined;
    }

    throw error;
  }
};

export const isIndexable = (club: ClubDetailResponse | undefined, audience: ClimberAudience): boolean =>
  club !== undefined && audience === "anonymous" && club.visibility === "Public" && !club.isHidden;

export const clubMetadata = async (
  locale: Locale,
  slug: string,
  club: ClubDetailResponse | undefined,
  audience: ClimberAudience,
): Promise<Metadata> => {
  if (!club) {
    return { robots: noIndex() };
  }

  const t = await getTranslations({ locale, namespace: "clubs.detail" });

  return {
    title: club.name,
    description: club.description ?? t("metaDescription", { name: club.name }),
    alternates: alternatesFor(locale, `/clubs/${slug}`),
    openGraph: { title: club.name, type: "website" },
    ...(isIndexable(club, audience) ? {} : { robots: noIndex() }),
  };
};

export const serializeJsonLd = (value: unknown): string => JSON.stringify(value).replace(/</g, "\\u003c");

export const clubJsonLd = (locale: Locale, club: ClubDetailResponse) => ({
  "@context": "https://schema.org",
  "@type": "SportsOrganization",
  name: club.name,
  sport: "Mountaineering",
  url: `${siteUrl()}/${locale}/clubs/${club.slug}`,
  ...(club.description ? { description: club.description } : {}),
});
