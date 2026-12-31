"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ApiError, readProblem } from "@/lib/api/client";
import { useEmailConfirmation } from "@/stores/emailConfirmation";
import { useFreshNavigation } from "./useFreshNavigation";
import { useProblemToast } from "./useProblemToast";

const requestRevocation = async (path: string): Promise<void> => {
  const response = await fetch(path, { method: "POST" });

  if (!response.ok) {
    throw new ApiError(await readProblem(response));
  }
};

export const useSignOut = () => {
  const navigateFresh = useFreshNavigation();
  const queryClient = useQueryClient();
  const reportProblem = useProblemToast();
  const [pending, setPending] = useState(false);
  const clearUnconfirmed = useEmailConfirmation((state) => state.clear);

  const revoke = async (path: string) => {
    setPending(true);

    try {
      await requestRevocation(path);
    } catch (error) {
      setPending(false);
      reportProblem(error);
      return;
    }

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
