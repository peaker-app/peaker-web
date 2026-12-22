import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FeedPage } from "@/components/features/feed/FeedPage";
import { serverFetch } from "@/lib/api/server";
import { loadFeedPage, type FeedPageView, type JsonFetcher } from "@/lib/feed/feedPage";
import { noIndex } from "@/lib/seo";

interface FeedRouteProps {
  params: Promise<{ locale: string }>;
}

const serverFetcher: JsonFetcher = <T,>(path: string) => serverFetch<T>(path, { authenticated: true });

const loadFirstPage = async (): Promise<FeedPageView | null> => {
  try {
    return await loadFeedPage(serverFetcher);
  } catch {
    return null;
  }
};

export async function generateMetadata({ params }: FeedRouteProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "feed" });

  return { title: t("title"), robots: noIndex() };
}

export default async function FeedRoute({ params }: FeedRouteProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("feed");
  const initialPage = await loadFirstPage();

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl leading-relaxed font-semibold text-start">{t("title")}</h1>
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground text-start">{t("intro")}</p>
      </header>
      <FeedPage initialPage={initialPage} />
    </div>
  );
}
