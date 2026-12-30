import { EyeOffIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/Alert";
import { Link } from "@/i18n/navigation";

export type HiddenContentKind = "ascent" | "profile" | "club";

export const HiddenContentBanner = ({ kind }: { kind: HiddenContentKind }) => {
  const t = useTranslations("moderation.hiddenBanner");

  return (
    <Alert variant="warning" role="status">
      <EyeOffIcon aria-hidden />
      <div className="flex flex-col gap-1">
        <AlertTitle>{t(`${kind}.title`)}</AlertTitle>
        <AlertDescription>{t(`${kind}.description`)}</AlertDescription>
        <Link href="/dashboard/notifications" className="font-medium underline">
          {t("action")}
        </Link>
      </div>
    </Alert>
  );
};
