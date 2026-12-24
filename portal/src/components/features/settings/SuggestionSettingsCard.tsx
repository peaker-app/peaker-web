"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { toast } from "sonner";
import { Label } from "@/components/ui/Label";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { suggestionSettingsKey } from "@/lib/social/suggestions";
import type { SuggestionSettingsResponse, UpdateSuggestionSettingsRequest } from "@/types/api";

const saveSetting = (suggestMe: boolean) =>
  apiFetch<void>(endpoints.social.suggestionSettings, {
    method: "PUT",
    body: JSON.stringify({ suggestMe } satisfies UpdateSuggestionSettingsRequest),
  });

const useSuggestionSettings = () => {
  const t = useTranslations("settings.profile.suggestions");
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: suggestionSettingsKey,
    queryFn: () => apiFetch<SuggestionSettingsResponse>(endpoints.social.suggestionSettings),
    retry: shouldRetry,
  });
  const mutation = useMutation<void, Error, boolean, SuggestionSettingsResponse | undefined>({
    mutationFn: saveSetting,
    onMutate: (suggestMe) => {
      const previous = queryClient.getQueryData<SuggestionSettingsResponse>(suggestionSettingsKey);
      queryClient.setQueryData<SuggestionSettingsResponse>(suggestionSettingsKey, { suggestMe });

      return previous;
    },
    onSuccess: (_result, suggestMe) => toast.success(t(suggestMe ? "enabled" : "disabled")),
    onError: (_error, _suggestMe, previous) => queryClient.setQueryData(suggestionSettingsKey, previous),
  });

  return { query, mutation };
};

export const SuggestionSettingsCard = () => {
  const t = useTranslations("settings.profile.suggestions");
  const toMessage = useProblemMessage();
  const headingId = useId();
  const inputId = useId();
  const helpId = useId();
  const { query, mutation } = useSuggestionSettings();
  const error = query.error ?? mutation.error;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4 rounded-md border border-border p-6">
      <h2 id={headingId} className="text-lg leading-relaxed font-semibold text-start">
        {t("heading")}
      </h2>
      <div className="flex items-start gap-3">
        <input
          id={inputId}
          type="checkbox"
          role="switch"
          checked={query.data?.suggestMe ?? true}
          disabled={!query.isSuccess || mutation.isPending}
          onChange={(event) => mutation.mutate(event.target.checked)}
          aria-describedby={helpId}
          className="mt-1 size-4"
        />
        <div className="flex flex-col gap-1">
          <Label htmlFor={inputId}>{t("label")}</Label>
          <p id={helpId} className="text-sm leading-relaxed text-muted-foreground text-start">
            {t("help")}
          </p>
        </div>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {toMessage(error)}
        </p>
      ) : null}
    </section>
  );
};
