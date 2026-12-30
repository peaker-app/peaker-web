import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NoticeForm } from "@/components/features/moderation/NoticeForm";
import { Link } from "@/i18n/navigation";

interface NoticePageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: NoticePageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "moderation.notice" });

  return { title: t("title"), description: t("intro") };
}

export default async function NoticePage({ params }: NoticePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("moderation.notice");

  return (
    <article className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl leading-relaxed font-semibold text-start">{t("title")}</h1>
        <p className="max-w-prose leading-relaxed text-muted-foreground text-start">{t("intro")}</p>
        <p className="max-w-prose leading-relaxed text-muted-foreground text-start">{t("deadline")}</p>
        <p className="max-w-prose leading-relaxed text-muted-foreground text-start">
          {t.rich("dataUse", {
            privacy: (chunks) => (
              <Link href="/legal/privacy" className="font-medium text-foreground underline">
                {chunks}
              </Link>
            ),
          })}
        </p>
      </header>
      <NoticeForm />
    </article>
  );
}
