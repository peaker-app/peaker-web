import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ChallengesPage } from "@/components/features/challenges/ChallengesPage";
import { noIndex } from "@/lib/seo";

interface ChallengesRouteProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: ChallengesRouteProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "challenges.page" });

  return { title: t("heading"), robots: noIndex() };
}

export default async function ChallengesRoute({ params }: ChallengesRouteProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("challenges.page");

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl leading-relaxed font-semibold text-start">{t("heading")}</h1>
      <ChallengesPage now={new Date().toISOString()} />
    </div>
  );
}
