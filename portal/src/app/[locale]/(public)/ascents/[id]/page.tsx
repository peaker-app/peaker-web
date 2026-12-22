import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { PublicAscentView } from "@/components/features/ascents/PublicAscentView";
import type { Locale } from "@/i18n/config";
import { loadPublicAscentData, publicAscentMetadata } from "@/lib/ascents/publicAscent";

export const revalidate = 300;
export const generateStaticParams = () => [];

interface AscentPageProps {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: AscentPageProps): Promise<Metadata> {
  const { locale, id } = await params;

  return publicAscentMetadata(locale as Locale, id, "anonymous");
}

export default async function PublicAscentPage({ params }: AscentPageProps) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const data = await loadPublicAscentData(id, "anonymous");

  if (!data) {
    notFound();
  }

  return <PublicAscentView {...data} locale={locale as Locale} kudoMode="anonymous" />;
}
