"use client";

import { useQuery } from "@tanstack/react-query";
import { MedalIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { useChallengeTitle } from "@/lib/challenges/useChallengeTitle";
import type { BadgeResponse } from "@/types/api";

export const ProfileBadges = ({ userId }: { userId: string }) => {
  const t = useTranslations("challenges.badges");
  const format = useFormatter();
  const title = useChallengeTitle();
  const query = useQuery({
    queryKey: ["social", "users", userId, "badges"],
    queryFn: () => apiFetch<BadgeResponse[]>(endpoints.social.userBadges(userId)),
    retry: shouldRetry,
  });

  if (query.isPending || query.isError) {
    return null;
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg leading-relaxed font-semibold text-start">{t("heading")}</h2>
      {query.data.length === 0 ? (
        <p className="text-sm leading-relaxed text-muted-foreground text-start">{t("empty")}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {query.data.map((badge) => (
            <li key={badge.challenge.id} className="flex items-center gap-3 rounded-md border border-border bg-card p-3">
              <MedalIcon aria-hidden className="size-6 shrink-0 text-primary" />
              <span className="flex min-w-0 flex-col">
                <span className="font-medium text-start">{title(badge.challenge)}</span>
                <span className="text-sm leading-relaxed text-muted-foreground">
                  {t("earnedOn", { date: format.dateTime(new Date(badge.earnedAtUtc), { dateStyle: "medium" }) })}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
