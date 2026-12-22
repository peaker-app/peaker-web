"use client";

import { useQuery } from "@tanstack/react-query";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { cardsById, cardsPath } from "@/lib/social/profileAccess";
import type { ProfileCardResponse } from "@/types/api";

export const useProfileCards = (userIds: readonly string[]) =>
  useQuery({
    queryKey: ["profiles", "cards", [...userIds].sort()],
    queryFn: async () =>
      cardsById(
        await apiFetch<ProfileCardResponse[]>(
          cardsPath(endpoints.profiles.cards, userIds),
        ),
      ),
    enabled: userIds.length > 0,
    retry: shouldRetry,
  });
