import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { alternatesFor, noIndex } from "@/lib/seo";
import type { PublicProfileResponse } from "@/types/api";
import type { ClimberAudience } from "./climberProfile";

export const climberMetadata = async (
  locale: Locale,
  slug: string,
  profile: PublicProfileResponse | undefined,
  audience: ClimberAudience,
): Promise<Metadata> => {
  if (!profile) {
    return { robots: noIndex() };
  }

  const t = await getTranslations({ locale, namespace: "profile.public" });

  return {
    title: profile.displayName,
    description: t("metaDescription", { name: profile.displayName }),
    alternates: alternatesFor(locale, `/climbers/${slug}`),
    openGraph: { title: profile.displayName, type: "profile" },
    ...(audience === "viewer" ? { robots: noIndex() } : {}),
  };
};
