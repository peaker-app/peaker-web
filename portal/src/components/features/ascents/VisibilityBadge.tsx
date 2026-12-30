import { LockIcon, UsersIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/Badge";
import type { AscentVisibility } from "@/types/api";

const icons = {
  Public: null,
  FollowersOnly: UsersIcon,
  Private: LockIcon,
} as const;

export const VisibilityBadge = ({ value }: { value: AscentVisibility }) => {
  const t = useTranslations("visibility");
  const Icon = icons[value];

  return (
    <Badge variant={value === "Public" ? "primary" : "neutral"}>
      {Icon ? <Icon aria-hidden className="size-3" /> : null}
      {t(value)}
    </Badge>
  );
};
