import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ClubMembersManager } from "@/components/features/clubs/ClubMembersManager";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { loadManagedClub } from "@/lib/clubs/managedClub";
import { noIndex } from "@/lib/seo";

interface ClubMembersRouteProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: ClubMembersRouteProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "clubs.manage" });

  return { title: t("title"), robots: noIndex() };
}

export default async function ClubMembersRoute({ params }: ClubMembersRouteProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const club = await loadManagedClub(slug);
  const t = await getTranslations("clubs.manage");
  const nav = await getTranslations("nav");

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb steps={[{ label: nav("clubs"), href: "/dashboard/clubs" }, { label: club.name, href: `/clubs/${club.slug}` }, { label: t("title") }]} />
      <h1 className="text-3xl leading-relaxed font-semibold text-start">{t("title")}</h1>
      <ClubMembersManager club={club} />
    </div>
  );
}
