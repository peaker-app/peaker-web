"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { useSessionState } from "@/components/layout/HeaderAuthActions";
import { Button } from "@/components/ui/Button";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { useProfileCards } from "@/hooks/useProfileCards";
import { apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { suggestionReason, suggestionsKey, suggestionsPath } from "@/lib/social/suggestions";
import type { ProfileCardResponse, SuggestionResponse } from "@/types/api";
import { FollowButton } from "./FollowButton";
import { ProfileCard } from "./ProfileCard";
import { useRowRemoval } from "./useRowRemoval";

interface Suggestion {
  card: ProfileCardResponse;
  suggestion: SuggestionResponse;
}

const dismiss = ({ userId }: { userId: string }) =>
  apiFetch<void>(endpoints.social.dismissSuggestion(userId), { method: "POST" });

const useSuggestions = () =>
  useQuery({
    queryKey: suggestionsKey,
    queryFn: () => apiFetch<SuggestionResponse[]>(suggestionsPath()),
    retry: shouldRetry,
  });

const useRemovals = () => {
  const queryClient = useQueryClient();
  const [followed, setFollowed] = useState<ReadonlySet<string>>(new Set());
  const dismissal = useRowRemoval({ mutationFn: dismiss, queryKey: suggestionsKey });

  return {
    touched: followed.size > 0 || dismissal.hidden.size > 0,
    failure: dismissal.failure,
    isGone: (userId: string) => followed.has(userId) || dismissal.hidden.has(userId),
    follow: (userId: string) => {
      setFollowed((current) => new Set(current).add(userId));
      void queryClient.invalidateQueries({ queryKey: suggestionsKey });
    },
    dismiss: (userId: string) => dismissal.run({ userId }),
  };
};

const useFocusAfterRemoval = (
  listRef: RefObject<HTMLUListElement | null>,
  headingRef: RefObject<HTMLHeadingElement | null>,
  visibleIds: string,
) => {
  const pending = useRef<number | null>(null);

  useEffect(() => {
    if (pending.current === null) {
      return;
    }

    const cards = listRef.current?.querySelectorAll<HTMLElement>(":scope > li a") ?? [];
    const target = cards[pending.current] ?? headingRef.current;
    pending.current = null;
    target?.focus();
  }, [listRef, headingRef, visibleIds]);

  return (index: number) => {
    pending.current = index;
  };
};

const ReasonText = ({ suggestion }: { suggestion: SuggestionResponse }) => {
  const t = useTranslations("social.suggestions");
  const reason = suggestionReason(suggestion);

  if (reason === null) {
    return null;
  }

  return reason.kind === "zone" ? t("zone") : t(reason.kind, { count: reason.count });
};

const SuggestionCard = ({
  item,
  onFollowed,
  onDismiss,
}: {
  item: Suggestion;
  onFollowed: () => void;
  onDismiss: () => void;
}) => {
  const t = useTranslations("social.suggestions");
  const { card } = item;

  return (
    <ProfileCard
      card={card}
      meta={<ReasonText suggestion={item.suggestion} />}
      actions={
        <>
          <FollowButton
            userId={card.userId}
            displayName={card.displayName}
            visibility={card.visibility}
            relationship="None"
            onFollowed={onFollowed}
          />
          <Button variant="ghost" onClick={onDismiss} aria-label={t("dismissLabel", { name: card.displayName })}>
            {t("dismiss")}
          </Button>
        </>
      }
    />
  );
};

const useVisibleSuggestions = (isGone: (userId: string) => boolean) => {
  const query = useSuggestions();
  const ids = (query.data ?? []).map((suggestion) => suggestion.userId);
  const { data: cards } = useProfileCards(ids, { keepPrevious: true });
  const items = (query.data ?? []).flatMap((suggestion) => {
    const card = cards?.get(suggestion.userId);

    return card && !isGone(suggestion.userId) ? [{ card, suggestion }] : [];
  });

  return { ready: query.isSuccess && (ids.length === 0 || cards !== undefined), items };
};

const SuggestionsSection = () => {
  const t = useTranslations("social.suggestions");
  const headingId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const removals = useRemovals();
  const { ready, items } = useVisibleSuggestions(removals.isGone);
  const focusAfter = useFocusAfterRemoval(listRef, headingRef, items.map((item) => item.card.userId).join());

  if (!ready || (items.length === 0 && !removals.touched)) {
    return null;
  }

  const remove = (index: number, action: () => void) => {
    focusAfter(index);
    action();
  };

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} ref={headingRef} tabIndex={-1} className="text-lg leading-relaxed font-semibold text-start outline-none">
        {t("heading")}
      </h2>
      {removals.failure ? (
        <p role="alert" className="text-sm text-destructive">
          {removals.failure}
        </p>
      ) : null}
      {items.length === 0 ? (
        <p className="text-sm leading-relaxed text-muted-foreground text-start">{t("exhausted")}</p>
      ) : (
        <ul ref={listRef} className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {items.map((item, index) => (
            <SuggestionCard
              key={item.card.userId}
              item={item}
              onFollowed={() => remove(index, () => removals.follow(item.card.userId))}
              onDismiss={() => remove(index, () => removals.dismiss(item.card.userId))}
            />
          ))}
        </ul>
      )}
    </section>
  );
};

export const FollowSuggestions = () => {
  const { data } = useSessionState();

  return data?.authenticated ? <SuggestionsSection /> : null;
};
