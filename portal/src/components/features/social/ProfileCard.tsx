import { LockIcon, UserIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { ProfileAvatar } from "@/components/features/profile/ProfileAvatar";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { slugHandle } from "@/lib/social/profileAccess";
import type { ProfileCardResponse } from "@/types/api";

export interface ProfileCardProps {
  card: ProfileCardResponse;
  meta?: ReactNode;
  actions?: ReactNode;
  as?: "li" | "div";
  linked?: boolean;
}

const cardShell =
  "relative flex min-w-0 flex-col gap-3 rounded-md border border-border bg-card p-4 sm:flex-row sm:items-center";

const CardName = ({ card, linked }: { card: ProfileCardResponse; linked: boolean }) =>
  linked ? (
    <Link
      href={`/climbers/${card.slug}`}
      dir="auto"
      className="wrap-break-word text-start font-medium outline-none after:absolute after:inset-0"
    >
      {card.displayName}
    </Link>
  ) : (
    <span dir="auto" className="wrap-break-word text-start font-medium">
      {card.displayName}
    </span>
  );

export const ProfileCard = ({
  card,
  meta,
  actions,
  as: Element = "li",
  linked = true,
}: ProfileCardProps) => {
  const t = useTranslations("social.card");

  return (
    <Element
      className={cn(
        cardShell,
        linked &&
          "hover:border-primary hover:bg-accent focus-within:ring-2 focus-within:ring-ring",
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <ProfileAvatar
          displayName={card.displayName}
          avatarUrl={card.avatarUrl}
          alt=""
          size="sm"
        />
        <div className="flex min-w-0 flex-col">
          <CardName card={card} linked={linked} />
          <span className="flex items-center gap-1 text-sm leading-relaxed text-muted-foreground">
            <span dir="ltr">{slugHandle(card.slug)}</span>
            {card.visibility === "Private" ? (
              <>
                <LockIcon aria-hidden className="size-3" />
                <span className="sr-only">{t("private")}</span>
              </>
            ) : null}
          </span>
          {meta ? (
            <span className="text-sm leading-relaxed text-muted-foreground">
              {meta}
            </span>
          ) : null}
        </div>
      </div>
      {actions ? (
        <div className="relative z-10 flex flex-wrap gap-2">{actions}</div>
      ) : null}
    </Element>
  );
};

export const ProfileCardFallback = ({
  meta,
  actions,
  label,
}: Pick<ProfileCardProps, "meta" | "actions"> & { label?: string }) => {
  const t = useTranslations("social.card");

  return (
    <li className={cardShell}>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-muted">
          <UserIcon aria-hidden className="size-5 text-muted-foreground" />
        </span>
        <div className="flex min-w-0 flex-col">
          <span className="font-medium text-muted-foreground">
            {label ?? t("unavailable")}
          </span>
          {meta ? (
            <span className="text-sm leading-relaxed text-muted-foreground">
              {meta}
            </span>
          ) : null}
        </div>
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </li>
  );
};
