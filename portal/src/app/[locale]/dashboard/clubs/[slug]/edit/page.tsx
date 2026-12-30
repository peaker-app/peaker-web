import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ClubForm } from "@/components/features/clubs/ClubForm";
import { DeleteClubSection } from "@/components/features/clubs/DeleteClubSection";
import { AvatarUploader } from "@/components/features/settings/AvatarUploader";
import { endpoints } from "@/lib/api/endpoints";
import { loadManagedClub } from "@/lib/clubs/managedClub";
import { noIndex } from "@/lib/seo";

interface EditClubRouteProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: EditClubRouteProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "clubs.form" });

  return { title: t("editTitle"), robots: noIndex() };
}

export default async function EditClubRoute({ params }: EditClubRouteProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const club = await loadManagedClub(slug);
  const t = await getTranslations("clubs.form");

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl leading-relaxed font-semibold text-start">{t("editTitle")}</h1>
      <AvatarUploader
        avatarUrl={club.avatarUrl}
        displayName={club.name}
        target={{ endpoint: endpoints.social.clubAvatar(club.id), namespace: "clubs.avatar" }}
      />
      <ClubForm club={club} />
      {club.myRole === "Owner" ? <DeleteClubSection club={club} /> : null}
    </div>
  );
}
