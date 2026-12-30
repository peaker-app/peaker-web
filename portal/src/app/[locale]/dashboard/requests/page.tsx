import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FollowRequestsPage } from "@/components/features/social/FollowRequestsPage";
import { parseRequestsTab } from "@/lib/social/followRequests";
import { noIndex } from "@/lib/seo";

interface RequestsPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
}

export async function generateMetadata({
  params,
}: RequestsPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "social.requests" });

  return { title: t("title"), robots: noIndex() };
}

export default async function RequestsPage({
  params,
  searchParams,
}: RequestsPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const tab = parseRequestsTab((await searchParams).tab);
  const t = await getTranslations("social.requests");

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl leading-relaxed font-semibold text-start">
          {t("title")}
        </h1>
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground text-start">
          {t("intro")}
        </p>
      </header>
      <FollowRequestsPage tab={tab} />
    </div>
  );
}
