import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { PublicAscentView } from "@/components/features/ascents/PublicAscentView";
import type { Locale } from "@/i18n/config";
import { loadPublicAscentData, publicAscentMetadata } from "@/lib/ascents/publicAscent";

export const dynamic = "force-dynamic";

interface ViewerAscentPageProps {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: ViewerAscentPageProps): Promise<Metadata> {
  const { locale, id } = await params;

  return publicAscentMetadata(locale as Locale, id, "viewer");
}

export default async function ViewerAscentPage({ params }: ViewerAscentPageProps) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const data = await loadPublicAscentData(id, "viewer");

  if (!data) {
    notFound();
  }

  return <PublicAscentView {...data} locale={locale as Locale} />;
}
