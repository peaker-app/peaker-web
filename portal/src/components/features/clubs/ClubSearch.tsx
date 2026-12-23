"use client";

import { SearchIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Pagination } from "@/components/feedback/Pagination";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Skeleton } from "@/components/ui/Skeleton";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { usePagedQuery } from "@/hooks/usePagedQuery";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { Link, useRouter } from "@/i18n/navigation";
import { ApiError } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { clubSearchHref, clubSearchPageSize, type ClubSearchQuery } from "@/lib/clubs/clubs";
import { searchDebounceMs, searchTermMaxLength } from "@/lib/social/climberSearch";
import type { ClubCardResponse } from "@/types/api";
import { ClubCard } from "./ClubCard";

const isRateLimited = (error: unknown): boolean => error instanceof ApiError && error.problem.status === 429;

const useClubSearchState = (initial: ClubSearchQuery) => {
  const router = useRouter();
  const [input, setInput] = useState(initial.q);
  const [page, setPage] = useState(initial.page);
  const term = useDebouncedValue(input.trim(), searchDebounceMs);
  const [searchedTerm, setSearchedTerm] = useState(term);
  const lastHref = useRef(clubSearchHref(initial));

  if (term !== searchedTerm) {
    setSearchedTerm(term);
    setPage(1);
  }

  useEffect(() => {
    const href = clubSearchHref({ q: term, page });

    if (href !== lastHref.current) {
      lastHref.current = href;
      router.replace(href, { scroll: false });
    }
  }, [router, term, page]);

  return { input, setInput, term, page, setPage };
};

const Results = ({ term, page, onPageChange }: { term: string; page: number; onPageChange: (page: number) => void }) => {
  const t = useTranslations("clubs.search");
  const toMessage = useProblemMessage();
  const query = usePagedQuery<ClubCardResponse>(["social", "clubs", "search", term], endpoints.social.clubSearch, {
    page,
    size: clubSearchPageSize,
    filters: { q: term || undefined },
  });

  if (query.isPending) {
    return <Skeleton aria-hidden className="h-40 w-full" />;
  }

  if (query.isError) {
    return isRateLimited(query.error) ? (
      <Alert variant="warning" role="alert">{toMessage(query.error)}</Alert>
    ) : (
      <ErrorState message={toMessage(query.error)} onRetry={() => void query.refetch()} />
    );
  }

  if (query.data.items.length === 0) {
    return (
      <EmptyState
        title={term ? t("empty", { query: term }) : t("emptyTop")}
        description={t("emptyHint")}
        action={<Button asChild variant="outline"><Link href="/dashboard/clubs/new">{t("create")}</Link></Button>}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p aria-live="polite" className="text-sm leading-relaxed text-muted-foreground">
        {term ? t("results", { count: query.data.totalCount }) : t("topHeading")}
      </p>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {query.data.items.map((club) => (
          <ClubCard key={club.id} club={club} />
        ))}
      </ul>
      <Pagination page={page} totalPages={query.data.totalPages} onPageChange={onPageChange} />
    </div>
  );
};

export const ClubSearch = ({ initial }: { initial: ClubSearchQuery }) => {
  const t = useTranslations("clubs.search");
  const inputId = useId();
  const { input, setInput, term, page, setPage } = useClubSearchState(initial);

  return (
    <div className="flex flex-col gap-4">
      <form role="search" onSubmit={(event) => event.preventDefault()} className="flex flex-col gap-2">
        <Label htmlFor={inputId}>{t("label")}</Label>
        <div className="relative">
          <SearchIcon aria-hidden className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id={inputId}
            type="search"
            role="searchbox"
            value={input}
            maxLength={searchTermMaxLength}
            onChange={(event) => setInput(event.target.value)}
            placeholder={t("placeholder")}
            className="ps-9"
          />
        </div>
      </form>
      <Results term={term} page={page} onPageChange={setPage} />
    </div>
  );
};
