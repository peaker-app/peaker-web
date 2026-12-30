import { buildQuery } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { SuggestionResponse } from "@/types/api";

export const suggestionsSize = 5;

export const suggestionsKey = ["social", "suggestions"] as const;

export const suggestionSettingsKey = ["social", "suggestion-settings"] as const;

export const suggestionsPath = (): string =>
  `${endpoints.social.suggestions}${buildQuery({ size: suggestionsSize })}`;

export type SuggestionReason =
  | { kind: "peaksAndZone"; count: number }
  | { kind: "peaks"; count: number }
  | { kind: "zone" }
  | null;

export const suggestionReason = ({ peaksInCommon, sameZone }: SuggestionResponse): SuggestionReason => {
  const count = peaksInCommon ?? 0;

  if (count > 0) {
    return sameZone ? { kind: "peaksAndZone", count } : { kind: "peaks", count };
  }

  return sameZone ? { kind: "zone" } : null;
};
