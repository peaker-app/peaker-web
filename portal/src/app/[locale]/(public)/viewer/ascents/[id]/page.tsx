import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { PublicAscentView } from "@/components/features/ascents/PublicAscentView";
import type { Locale } from "@/i18n/config";
import { loadPublicAscentData, publicAscentMetadata } from "@/lib/ascents/publicAscent";
import { getSession } from "@/lib/auth/session";
import { kudoModeFor } from "@/lib/social/kudos";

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

  const session = await getSession();

  return (
    <PublicAscentView
      {...data}
      locale={locale as Locale}
      kudoMode={kudoModeFor(data.ascent.userId, session?.userId)}
      viewerId={session?.userId}
    />
  );
}
