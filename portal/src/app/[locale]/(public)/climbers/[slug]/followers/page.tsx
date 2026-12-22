import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FollowListPage } from "@/components/features/social/FollowListPage";
import { parsePage } from "@/lib/social/followList";
import { noIndex } from "@/lib/seo";

export const dynamic = "force-dynamic";

interface FollowListRouteProps {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
}

export async function generateMetadata({
  params,
}: FollowListRouteProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "social.lists" });

  return { title: t("tabs.followers"), robots: noIndex() };
}

export default async function FollowListRoute({
  params,
  searchParams,
}: FollowListRouteProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const page = parsePage((await searchParams).page);

  return <FollowListPage slug={slug} tab="followers" page={page} />;
}
