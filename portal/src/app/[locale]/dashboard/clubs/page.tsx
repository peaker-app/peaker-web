import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MyClubsPage } from "@/components/features/clubs/MyClubsPage";
import { Button } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";
import { noIndex } from "@/lib/seo";

interface MyClubsRouteProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: MyClubsRouteProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "clubs.mine" });

  return { title: t("title"), robots: noIndex() };
}

export default async function MyClubsRoute({ params }: MyClubsRouteProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("clubs.mine");

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl leading-relaxed font-semibold text-start">{t("title")}</h1>
          <p className="max-w-prose text-sm leading-relaxed text-muted-foreground text-start">{t("intro")}</p>
        </div>
        <Button asChild>
          <Link href="/dashboard/clubs/new">{t("create")}</Link>
        </Button>
      </header>
      <MyClubsPage />
    </div>
  );
}
