import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";
import type { Visibility } from "@/types/api";

export interface FollowSignInLinkProps {
  slug: string;
  visibility: Visibility;
}

export const FollowSignInLink = ({ slug, visibility }: FollowSignInLinkProps) => {
  const t = useTranslations("social.follow");

  return (
    <Link
      href={{ pathname: "/login", query: { next: `/climbers/${slug}` } }}
      className={buttonVariants({ variant: "primary" })}
    >
      {t(visibility === "Private" ? "state.request" : "state.follow")}
    </Link>
  );
};
