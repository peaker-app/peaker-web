"use client";

import { apiFetch } from "@/lib/api/client";
import {
  actionRequest,
  followRequestsKey,
  type RequestAction,
} from "@/lib/social/followRequests";
import { useRowRemoval } from "./useRowRemoval";

interface ActionVariables {
  action: RequestAction;
  userId: string;
}

const sendAction = ({ action, userId }: ActionVariables) => {
  const { path, method } = actionRequest(action, userId);

  return apiFetch<void>(path, { method });
};

export const useFollowRequestActions = () => {
  const { hidden, failure, run } = useRowRemoval<ActionVariables>({
    mutationFn: sendAction,
    queryKey: followRequestsKey,
  });

  return {
    hidden,
    failure,
    run: (action: RequestAction, userId: string) => run({ action, userId }),
  };
};
