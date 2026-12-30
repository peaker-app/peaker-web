"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { apiFetch } from "@/lib/api/client";
import { cardsById } from "@/lib/social/profileAccess";
import { fetchProfileCards } from "@/lib/social/profileCards";

export const useProfileCards = (userIds: readonly string[], { keepPrevious = false } = {}) =>
  useQuery({
    queryKey: ["profiles", "cards", [...userIds].sort()],
    queryFn: async () => cardsById(await fetchProfileCards(apiFetch, userIds)),
    enabled: userIds.length > 0,
    placeholderData: keepPrevious ? keepPreviousData : undefined,
    retry: shouldRetry,
  });
