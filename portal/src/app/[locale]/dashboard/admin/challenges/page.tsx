import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { AdminChallengeList } from "@/components/features/challenges/AdminChallengeList";
import { ChallengeForm } from "@/components/features/challenges/ChallengeForm";
import { getSession } from "@/lib/auth/session";
import { monthValue } from "@/lib/challenges/challenges";
import { noIndex } from "@/lib/seo";

interface AdminChallengesRouteProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: AdminChallengesRouteProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "challenges.admin" });

  return { title: t("heading"), robots: noIndex() };
}

export default async function AdminChallengesRoute({ params }: AdminChallengesRouteProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const session = await getSession();

  if (!session?.isAdmin) {
    notFound();
  }

  const t = await getTranslations("challenges.admin");
  const now = new Date();

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl leading-relaxed font-semibold text-start">{t("heading")}</h1>
        <p className="max-w-prose leading-relaxed text-muted-foreground text-start">{t("intro")}</p>
      </header>
      <section className="flex flex-col gap-4">
        <h2 className="text-lg leading-relaxed font-semibold text-start">{t("form.legend")}</h2>
        <ChallengeForm initialMonth={monthValue(now)} />
      </section>
      <section className="flex flex-col gap-4">
        <h2 className="text-lg leading-relaxed font-semibold text-start">{t("list.heading")}</h2>
        <AdminChallengeList now={now.toISOString()} />
      </section>
    </div>
  );
}
