"use client";

import { SearchIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useRouter } from "@/i18n/navigation";
import {
  climberSearchHref,
  isSearchable,
  searchDebounceMs,
  searchTermMaxLength,
  type ClimberSearchQuery,
} from "@/lib/social/climberSearch";
import { ClimberSearchResults } from "./ClimberSearchResults";
import { FollowSuggestions } from "./FollowSuggestions";

const useSearchUrlSync = (term: string, page: number) => {
  const router = useRouter();
  const lastHref = useRef(climberSearchHref({ q: term, page }));

  useEffect(() => {
    const href = climberSearchHref({ q: term, page });

    if (href !== lastHref.current) {
      lastHref.current = href;
      router.replace(href, { scroll: false });
    }
  }, [router, term, page]);
};

const useClimberSearchState = (initial: ClimberSearchQuery) => {
  const [input, setInput] = useState(initial.q);
  const [page, setPage] = useState(initial.page);
  const term = useDebouncedValue(input.trim(), searchDebounceMs);
  const [searchedTerm, setSearchedTerm] = useState(term);

  if (term !== searchedTerm) {
    setSearchedTerm(term);
    setPage(1);
  }

  useSearchUrlSync(term, page);

  return { input, setInput, term, page, setPage };
};

export const ClimberSearch = ({ initial }: { initial: ClimberSearchQuery }) => {
  const t = useTranslations("social.search");
  const inputId = useId();
  const helpId = useId();
  const { input, setInput, term, page, setPage } = useClimberSearchState(initial);

  return (
    <div className="flex flex-col gap-4">
      <form
        role="search"
        onSubmit={(event) => event.preventDefault()}
        className="flex flex-col gap-2"
      >
        <Label htmlFor={inputId}>{t("label")}</Label>
        <div className="relative">
          <SearchIcon
            aria-hidden
            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id={inputId}
            type="search"
            role="searchbox"
            value={input}
            maxLength={searchTermMaxLength}
            onChange={(event) => setInput(event.target.value)}
            placeholder={t("placeholder")}
            aria-describedby={helpId}
            className="ps-9"
          />
        </div>
        <p id={helpId} className="text-sm leading-relaxed text-muted-foreground">
          {t("help")}
        </p>
      </form>
      <ClimberSearchResults term={term} page={page} onPageChange={setPage} />
      {isSearchable(term) ? null : <FollowSuggestions />}
    </div>
  );
};
