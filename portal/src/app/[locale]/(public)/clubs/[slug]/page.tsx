import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ClubView } from "@/components/features/clubs/ClubView";
import type { Locale } from "@/i18n/config";
import { clubJsonLd, clubMetadata, isIndexable, loadClub } from "@/lib/clubs/clubPage";
import { serializeJsonLd } from "@/lib/seo";

export const revalidate = 300;
export const generateStaticParams = () => [];

interface ClubPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: ClubPageProps): Promise<Metadata> {
  const { locale, slug } = await params;

  return clubMetadata(locale as Locale, slug, await loadClub(slug, "anonymous"), "anonymous");
}

export default async function ClubPage({ params }: ClubPageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const club = await loadClub(slug, "anonymous");

  if (!club) {
    notFound();
  }

  return (
    <>
      {isIndexable(club, "anonymous") ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(clubJsonLd(locale as Locale, club)) }} />
      ) : null}
      <ClubView club={club} />
    </>
  );
}
