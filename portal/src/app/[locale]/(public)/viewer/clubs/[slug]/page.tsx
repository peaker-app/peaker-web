import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ClubView } from "@/components/features/clubs/ClubView";
import type { Locale } from "@/i18n/config";
import { getSession } from "@/lib/auth/session";
import { clubMetadata, loadClub } from "@/lib/clubs/clubPage";

export const dynamic = "force-dynamic";

interface ViewerClubPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: ViewerClubPageProps): Promise<Metadata> {
  const { locale, slug } = await params;

  return clubMetadata(locale as Locale, slug, await loadClub(slug, "viewer"), "viewer");
}

export default async function ViewerClubPage({ params }: ViewerClubPageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const [club, session] = await Promise.all([loadClub(slug, "viewer"), getSession()]);

  if (!club) {
    notFound();
  }

  return <ClubView club={club} viewerId={session?.userId} />;
}
