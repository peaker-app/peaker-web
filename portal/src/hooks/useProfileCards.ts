"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { cardsById, cardsPath } from "@/lib/social/profileAccess";
import type { ProfileCardResponse } from "@/types/api";

export const useProfileCards = (userIds: readonly string[], { keepPrevious = false } = {}) =>
  useQuery({
    queryKey: ["profiles", "cards", [...userIds].sort()],
    queryFn: async () =>
      cardsById(
        await apiFetch<ProfileCardResponse[]>(
          cardsPath(endpoints.profiles.cards, userIds),
        ),
      ),
    enabled: userIds.length > 0,
    placeholderData: keepPrevious ? keepPreviousData : undefined,
    retry: shouldRetry,
  });
