import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ClimberSearch } from "@/components/features/social/ClimberSearch";
import type { Locale } from "@/i18n/config";
import { parseClimberSearch } from "@/lib/social/climberSearch";
import { alternatesFor, noIndex } from "@/lib/seo";

interface ClimbersPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  params,
  searchParams,
}: ClimbersPageProps): Promise<Metadata> {
  const { locale } = await params;
  const query = parseClimberSearch(await searchParams);
  const t = await getTranslations({ locale, namespace: "social.search" });

  return {
    title: t("title"),
    description: t("intro"),
    alternates: alternatesFor(locale as Locale, "/climbers"),
    ...(query.q || query.page > 1 ? { robots: noIndex() } : {}),
  };
}

export default async function ClimbersPage({
  params,
  searchParams,
}: ClimbersPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const query = parseClimberSearch(await searchParams);
  const t = await getTranslations("social.search");

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl leading-relaxed font-semibold text-start">
          {t("title")}
        </h1>
        <p className="max-w-prose leading-relaxed text-muted-foreground text-start">
          {t("intro")}
        </p>
      </div>
      <ClimberSearch initial={query} />
    </div>
  );
}
