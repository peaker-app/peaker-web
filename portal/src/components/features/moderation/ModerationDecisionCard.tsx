"use client";

import { ShieldAlertIcon, ShieldCheckIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { decisionTargetHref, type ModerationDecision } from "@/lib/moderation/notifications";

export interface ModerationDecisionCardProps {
  entry: ModerationDecision;
  contactEmail: string;
  unread?: boolean;
  onOpen?: () => void;
}

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex flex-col gap-0.5">
    <dt className="text-sm leading-relaxed font-medium text-start">{label}</dt>
    <dd className="text-sm leading-relaxed text-muted-foreground text-start">{children}</dd>
  </div>
);

export const ModerationDecisionCard = ({ entry, contactEmail, unread = false, onOpen }: ModerationDecisionCardProps) => {
  const t = useTranslations("moderation");
  const unreadLabel = useTranslations("notifications")("unread");
  const format = useFormatter();
  const { decision } = entry;
  const href = decisionTargetHref(decision);
  const Icon = decision.action === "Hide" ? ShieldAlertIcon : ShieldCheckIcon;

  return (
    <article
      id={`notification-${entry.id}`}
      tabIndex={-1}
      className={cn("flex flex-col gap-4 rounded-md border bg-card p-4 outline-none", unread ? "border-primary bg-accent/40" : "border-border")}
    >
      <header className="flex items-start gap-3">
        <Icon aria-hidden className="mt-1 size-5 shrink-0 text-muted-foreground" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="font-semibold leading-relaxed text-start">
            {t(`decision.title.${decision.action}.${decision.targetType}`)}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground text-start">
            {format.dateTime(new Date(decision.decidedAtUtc), { dateStyle: "long", timeStyle: "short" })}
            {unread ? <span className="sr-only">{unreadLabel}</span> : null}
          </p>
        </div>
      </header>
      <dl className="flex flex-col gap-3">
        <Fact label={t("decision.reason")}>{t(`reasons.${decision.reason}`)}</Fact>
        <Fact label={t("decision.statement")}>
          <span dir="auto" className="block w-fit whitespace-pre-wrap">
            {decision.statement}
          </span>
        </Fact>
        <Fact label={t("decision.origin")}>{t(`decision.origins.${decision.origin}`)}</Fact>
      </dl>
      {href ? (
        <Link href={href} onClick={onOpen} className="self-start text-sm font-medium underline">
          {t(`decision.view.${decision.targetType}`)}
        </Link>
      ) : null}
      <p className="text-sm leading-relaxed text-muted-foreground text-start">
        {t.rich("decision.respond", {
          address: contactEmail,
          email: (chunks) => (
            <a href={`mailto:${contactEmail}`} dir="ltr" className="font-medium text-foreground underline">
              {chunks}
            </a>
          ),
        })}
      </p>
    </article>
  );
};
