import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ClubForm } from "@/components/features/clubs/ClubForm";
import { noIndex } from "@/lib/seo";

interface NewClubRouteProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: NewClubRouteProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "clubs.form" });

  return { title: t("createTitle"), robots: noIndex() };
}

export default async function NewClubRoute({ params }: NewClubRouteProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("clubs.form");

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl leading-relaxed font-semibold text-start">{t("createTitle")}</h1>
      <ClubForm />
    </div>
  );
}
