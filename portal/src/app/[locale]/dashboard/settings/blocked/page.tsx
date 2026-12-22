import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BlockedUsersPage } from "@/components/features/social/BlockedUsersPage";
import { noIndex } from "@/lib/seo";

interface BlockedPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: BlockedPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "social.blocked" });

  return { title: t("title"), robots: noIndex() };
}

export default async function BlockedPage({ params }: BlockedPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("social.blocked");

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl leading-relaxed font-semibold text-start">{t("title")}</h1>
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground text-start">
          {t("intro")}
        </p>
      </header>
      <BlockedUsersPage />
    </div>
  );
}
