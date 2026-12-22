import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export interface FollowCountsProps {
  slug: string;
  followersCount: number;
  followingCount: number;
  linkable: boolean;
}

export const FollowCounts = ({
  slug,
  followersCount,
  followingCount,
  linkable,
}: FollowCountsProps) => {
  const t = useTranslations("social.counts");
  const entries = [
    { key: "followers", label: t("followers", { count: followersCount }) },
    { key: "following", label: t("following", { count: followingCount }) },
  ] as const;

  return (
    <ul
      aria-label={t("label")}
      className="flex flex-wrap justify-center gap-6 text-sm leading-relaxed md:justify-start"
    >
      {entries.map(({ key, label }) => (
        <li key={key}>
          {linkable ? (
            <Link
              href={`/climbers/${slug}/${key}`}
              className="font-medium tabular-nums hover:underline"
            >
              {label}
            </Link>
          ) : (
            <span className="font-medium tabular-nums">{label}</span>
          )}
        </li>
      ))}
    </ul>
  );
};
