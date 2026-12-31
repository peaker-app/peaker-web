import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { feedQueryKey } from "@/lib/feed/feedPage";

export const useRefreshFeed = () => {
  const queryClient = useQueryClient();

  return useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: feedQueryKey });
  }, [queryClient]);
};
