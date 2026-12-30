import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ClimberProfileView } from "@/components/features/profile/ClimberProfileView";
import type { Locale } from "@/i18n/config";
import {
  loadClimberProfile,
  loadRelationshipSummary,
} from "@/lib/social/climberProfile";
import { climberMetadata } from "@/lib/social/climberMetadata";

export const revalidate = 300;
export const generateStaticParams = () => [];

interface ClimberPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({
  params,
}: ClimberPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const profile = await loadClimberProfile(slug, "anonymous");

  return climberMetadata(locale as Locale, slug, profile, "anonymous");
}

export default async function PublicProfilePage({ params }: ClimberPageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const profile = await loadClimberProfile(slug, "anonymous");

  if (!profile) {
    notFound();
  }

  const summary = await loadRelationshipSummary(profile.userId, "anonymous");

  return (
    <ClimberProfileView profile={profile} summary={summary} audience="anonymous" />
  );
}
