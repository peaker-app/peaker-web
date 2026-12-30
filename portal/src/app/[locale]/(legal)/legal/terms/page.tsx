import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LegalDocument } from "@/components/features/legal/LegalDocument";
import { Link } from "@/i18n/navigation";

interface LegalPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({
  params,
}: LegalPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "legal.terms" });

  return { title: t("title") };
}

export default async function TermsPage({ params }: LegalPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("legal.terms");

  return (
    <LegalDocument id="terms">
      <p className="max-w-prose leading-relaxed text-start">
        <Link href="/legal/report" className="font-medium underline">
          {t("noticeLink")}
        </Link>
      </p>
    </LegalDocument>
  );
}
