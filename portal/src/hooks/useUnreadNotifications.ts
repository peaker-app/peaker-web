"use client";

import { useQuery } from "@tanstack/react-query";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { fetchUnreadCount, unreadNotificationsKey } from "@/lib/notifications/inbox";

export const useUnreadNotifications = (enabled = true): number => {
  const { data } = useQuery({
    queryKey: unreadNotificationsKey,
    queryFn: fetchUnreadCount,
    refetchOnWindowFocus: true,
    retry: shouldRetry,
    enabled,
  });

  return data ?? 0;
};
