import { MedalIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

export const BadgeMark = ({ earnedAtUtc }: { earnedAtUtc: string }) => {
  const t = useTranslations("challenges.card");
  const format = useFormatter();

  return (
    <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
      <MedalIcon aria-hidden className="size-4" />
      {t("earned", { date: format.dateTime(new Date(earnedAtUtc), { dateStyle: "medium" }) })}
    </span>
  );
};
