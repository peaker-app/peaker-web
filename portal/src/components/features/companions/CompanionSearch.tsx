"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useId, useState, type KeyboardEvent } from "react";
import { ProfileAvatar } from "@/components/features/profile/ProfileAvatar";
import { Input } from "@/components/ui/Input";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { apiFetch, buildQuery } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { cn } from "@/lib/cn";
import {
  isSearchable,
  searchDebounceMs,
  searchTermMaxLength,
  searchTermMinLength,
} from "@/lib/social/climberSearch";
import { slugHandle } from "@/lib/social/profileAccess";
import type { PagedResponse, ProfileCardResponse } from "@/types/api";

const resultSize = 10;

export interface CompanionSearchProps {
  inputId: string;
  excludedIds: readonly string[];
  disabled: boolean;
  describedBy?: string;
  invalid?: boolean;
  onPick: (card: ProfileCardResponse) => void;
}

const useCompanionResults = (term: string, excludedIds: readonly string[], enabled: boolean) => {
  const search = useQuery({
    queryKey: ["profiles", "search", "companions", term],
    queryFn: () =>
      apiFetch<PagedResponse<ProfileCardResponse>>(
        `${endpoints.profiles.search}${buildQuery({ q: term, page: 1, size: resultSize })}`,
      ),
    enabled: enabled && isSearchable(term),
    retry: false,
  });

  return {
    options: (search.data?.items ?? []).filter((card) => !excludedIds.includes(card.userId)),
    settled: !search.isPending && !search.isFetching,
  };
};

export const CompanionSearch = ({
  inputId,
  excludedIds,
  disabled,
  describedBy,
  invalid,
  onPick,
}: CompanionSearchProps) => {
  const t = useTranslations("ascentForm.tagged");
  const listId = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const term = useDebouncedValue(query.trim(), searchDebounceMs);
  const { options, settled } = useCompanionResults(term, excludedIds, !disabled);
  const showList = open && isSearchable(term) && !disabled;

  const pick = (card: ProfileCardResponse) => {
    onPick(card);
    setQuery("");
    setActive(0);
    setOpen(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }

    if (options.length === 0 || !["ArrowDown", "ArrowUp", "Enter"].includes(event.key)) {
      return;
    }

    event.preventDefault();

    if (event.key === "Enter") {
      const option = options[active];
      if (option) {
        pick(option);
      }
      return;
    }

    const delta = event.key === "ArrowDown" ? 1 : -1;
    setActive((current) => (current + delta + options.length) % options.length);
    setOpen(true);
  };

  const status = () => {
    if (!isSearchable(term)) {
      return query.trim().length > 0 ? t("minLength", { min: searchTermMinLength }) : "";
    }

    return settled ? t("results", { count: options.length }) : "";
  };

  return (
    <div className="relative flex flex-col gap-2">
      <Input
        id={inputId}
        role="combobox"
        type="text"
        autoComplete="off"
        disabled={disabled}
        maxLength={searchTermMaxLength}
        aria-expanded={showList && options.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && options[active] ? `${listId}-${active}` : undefined}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        placeholder={t("placeholder")}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
      />

      <p aria-live="polite" className="text-sm leading-relaxed text-muted-foreground">
        {disabled ? "" : status()}
      </p>

      {showList ? (
        <ul
          id={listId}
          role="listbox"
          aria-label={t("label")}
          className="absolute inset-x-0 top-12 z-20 max-h-72 overflow-y-auto rounded-md border border-border bg-card shadow-lg"
        >
          {options.map((card, index) => (
            <li
              key={card.userId}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              onMouseDown={(event) => {
                event.preventDefault();
                pick(card);
              }}
              className={cn(
                "flex cursor-pointer items-center gap-3 p-3 text-start",
                index === active && "bg-accent text-accent-foreground",
              )}
            >
              <ProfileAvatar displayName={card.displayName} avatarUrl={card.avatarUrl} alt="" size="sm" />
              <span className="flex min-w-0 flex-col">
                <span dir="auto" className="max-w-full self-start truncate font-medium">{card.displayName}</span>
                <span dir="ltr" className="text-sm text-muted-foreground">{slugHandle(card.slug)}</span>
              </span>
            </li>
          ))}
          {options.length === 0 && settled ? (
            <li className="p-3 text-start text-muted-foreground">{t("empty", { query: term })}</li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
};
