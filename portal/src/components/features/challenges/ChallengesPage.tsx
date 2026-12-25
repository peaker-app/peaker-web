"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { challengesQueryKey, splitByMonth } from "@/lib/challenges/challenges";
import type { ChallengeResponse } from "@/types/api";
import { ChallengeCard } from "./ChallengeCard";

export const useChallenges = () =>
  useQuery({
    queryKey: challengesQueryKey,
    queryFn: () => apiFetch<ChallengeResponse[]>(endpoints.social.challenges),
    retry: shouldRetry,
  });

const ChallengeSection = ({ heading, empty, items, today }: { heading: string; empty: string; items: ChallengeResponse[]; today: string }) => (
  <section className="flex flex-col gap-3">
    <h2 className="text-lg leading-relaxed font-semibold text-start">{heading}</h2>
    {items.length === 0 ? (
      <EmptyState title={empty} />
    ) : (
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {items.map((item) => (
          <ChallengeCard key={item.challenge.id} item={item} today={today} />
        ))}
      </ul>
    )}
  </section>
);

export const ChallengesPage = ({ now }: { now: string }) => {
  const t = useTranslations("challenges.page");
  const query = useChallenges();
  const today = new Date(now);

  if (query.isPending) {
    return <Skeleton aria-hidden className="h-48 w-full" />;
  }

  if (query.isError) {
    return <ErrorState message={t("unavailable")} onRetry={() => void query.refetch()} />;
  }

  const { current, upcoming } = splitByMonth(query.data, today);
  const day = today.toISOString().slice(0, 10);

  return (
    <div className="flex flex-col gap-6">
      <p className="max-w-prose leading-relaxed text-muted-foreground text-start">{t("note")}</p>
      <ChallengeSection heading={t("current")} empty={t("emptyCurrent")} items={current} today={day} />
      <ChallengeSection heading={t("upcoming")} empty={t("emptyUpcoming")} items={upcoming} today={day} />
    </div>
  );
};
