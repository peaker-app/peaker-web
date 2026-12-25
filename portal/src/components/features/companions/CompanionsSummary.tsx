import { useTranslations } from "next-intl";
import type { ProfileCardResponse } from "@/types/api";

export const CompanionsSummary = ({ cards }: { cards: readonly ProfileCardResponse[] }) => {
  const t = useTranslations("ascents.companions");
  const [first] = cards;

  if (!first) {
    return null;
  }

  return (
    <span dir="auto" className="text-sm leading-relaxed text-muted-foreground">
      {t("summary", { first: first.displayName, others: cards.length - 1 })}
    </span>
  );
};
