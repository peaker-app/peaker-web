import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ClubSearch } from "@/components/features/clubs/ClubSearch";
import { Button } from "@/components/ui/Button";
import type { Locale } from "@/i18n/config";
import { Link } from "@/i18n/navigation";
import { parseClimberSearch } from "@/lib/social/climberSearch";
import { alternatesFor, noIndex } from "@/lib/seo";

interface ClubsPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params, searchParams }: ClubsPageProps): Promise<Metadata> {
  const { locale } = await params;
  const query = parseClimberSearch(await searchParams);
  const t = await getTranslations({ locale, namespace: "clubs.search" });

  return {
    title: t("title"),
    description: t("intro"),
    alternates: alternatesFor(locale as Locale, "/clubs"),
    ...(query.q || query.page > 1 ? { robots: noIndex() } : {}),
  };
}

export default async function ClubsPage({ params, searchParams }: ClubsPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const query = parseClimberSearch(await searchParams);
  const t = await getTranslations("clubs.search");

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl leading-relaxed font-semibold text-start">{t("title")}</h1>
          <p className="max-w-prose leading-relaxed text-muted-foreground text-start">{t("intro")}</p>
        </div>
        <Button asChild>
          <Link href="/dashboard/clubs/new">{t("create")}</Link>
        </Button>
      </div>
      <ClubSearch initial={query} />
    </div>
  );
}
