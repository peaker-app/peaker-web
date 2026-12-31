"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useEmailConfirmation } from "@/stores/emailConfirmation";
import { useFreshNavigation } from "./useFreshNavigation";

export const useSignOut = () => {
  const navigateFresh = useFreshNavigation();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);
  const clearUnconfirmed = useEmailConfirmation((state) => state.clear);

  const revoke = async (path: string) => {
    setPending(true);
    await fetch(path, { method: "POST" });
    queryClient.clear();
    clearUnconfirmed();
    navigateFresh("/");
  };

  return {
    pending,
    signOut: () => revoke("/api/auth/logout"),
    signOutEverywhere: () => revoke("/api/auth/logout/all"),
  };
};
