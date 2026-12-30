import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NotificationsPage } from "@/components/features/moderation/NotificationsPage";
import { legalEntity } from "@/lib/legal/entity";
import { noIndex } from "@/lib/seo";

interface NotificationsRouteProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: NotificationsRouteProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "moderation.notifications" });

  return { title: t("title"), robots: noIndex() };
}

export default async function NotificationsRoute({ params }: NotificationsRouteProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("moderation.notifications");

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl leading-relaxed font-semibold text-start">{t("title")}</h1>
      <NotificationsPage contactEmail={legalEntity.email} />
    </div>
  );
}
