"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Pagination } from "@/components/feedback/Pagination";
import { Skeleton } from "@/components/ui/Skeleton";
import { usePagedQuery } from "@/hooks/usePagedQuery";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { useProfileCards } from "@/hooks/useProfileCards";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import {
  followRequestsKey,
  requestsPathFor,
  requestsTabHref,
  requestsTabs,
  type RequestsTab,
} from "@/lib/social/followRequests";
import type { FollowListItemResponse } from "@/types/api";
import { FollowRequestRow } from "./FollowRequestRow";
import { useFollowRequestActions } from "./useFollowRequestActions";

const pageSize = 20;

const RequestsTabs = ({ active }: { active: RequestsTab }) => {
  const t = useTranslations("social.requests");

  return (
    <nav aria-label={t("tabsLabel")} className="flex gap-2 border-b border-border">
      {requestsTabs.map((tab) => (
        <Link
          key={tab}
          href={requestsTabHref(tab)}
          aria-current={tab === active ? "page" : undefined}
          className={cn(
            "-mb-px flex min-h-11 items-center border-b-2 px-3 text-sm",
            tab === active
              ? "border-primary font-medium"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {t(`tabs.${tab}`)}
        </Link>
      ))}
    </nav>
  );
};

const RequestsSkeleton = () => (
  <ul aria-hidden className="flex flex-col gap-3">
    {Array.from({ length: 4 }, (_, index) => (
      <li key={index}>
        <Skeleton className="h-20 w-full" />
      </li>
    ))}
  </ul>
);

const RequestsList = ({ tab }: { tab: RequestsTab }) => {
  const t = useTranslations("social.requests");
  const toMessage = useProblemMessage();
  const [page, setPage] = useState(1);
  const query = usePagedQuery<FollowListItemResponse>(
    [...followRequestsKey, tab],
    requestsPathFor(tab),
    { page, size: pageSize },
  );
  const { hidden, failure, run } = useFollowRequestActions();
  const items = (query.data?.items ?? []).filter((item) => !hidden.has(item.userId));
  const cards = useProfileCards(query.data?.items.map((item) => item.userId) ?? []);

  if (query.isPending) {
    return <RequestsSkeleton />;
  }

  if (query.isError) {
    return <ErrorState message={toMessage(query.error)} onRetry={() => void query.refetch()} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <p aria-live="polite" className="text-sm leading-relaxed text-destructive empty:hidden">
        {failure ?? (cards.isError ? t("cardsUnavailable") : "")}
      </p>
      {items.length === 0 ? (
        <EmptyState
          title={t(`empty.${tab}.title`)}
          description={tab === "received" ? t("empty.received.description") : undefined}
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <FollowRequestRow
              key={item.userId}
              tab={tab}
              item={item}
              card={cards.data?.get(item.userId)}
              onAction={run}
            />
          ))}
        </ul>
      )}
      <Pagination page={page} totalPages={query.data.totalPages} onPageChange={setPage} />
    </div>
  );
};

export const FollowRequestsPage = ({ tab }: { tab: RequestsTab }) => (
  <div className="flex flex-col gap-6">
    <RequestsTabs active={tab} />
    <RequestsList key={tab} tab={tab} />
  </div>
);
