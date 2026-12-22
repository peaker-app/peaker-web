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

export const dynamic = "force-dynamic";

interface ViewerClimberPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({
  params,
}: ViewerClimberPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const profile = await loadClimberProfile(slug, "viewer");

  return climberMetadata(locale as Locale, slug, profile, "viewer");
}

export default async function ViewerClimberPage({
  params,
}: ViewerClimberPageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const profile = await loadClimberProfile(slug, "viewer");

  if (!profile) {
    notFound();
  }

  const summary = await loadRelationshipSummary(profile.userId, "viewer");

  return (
    <ClimberProfileView profile={profile} summary={summary} audience="viewer" />
  );
}
