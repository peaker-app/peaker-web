import { EyeOffIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";

export const HiddenBadge = ({ className }: { className?: string }) => {
  const t = useTranslations("moderation");

  return (
    <Badge variant="warning" className={cn("shrink-0", className)}>
      <EyeOffIcon aria-hidden className="size-3" />
      {t("hiddenBadge")}
    </Badge>
  );
};
