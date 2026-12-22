"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { ApiError, apiFetch } from "@/lib/api/client";
import {
  actionRequest,
  followRequestsKey,
  type RequestAction,
} from "@/lib/social/followRequests";

interface ActionVariables {
  action: RequestAction;
  userId: string;
}

const isAlreadyGone = (error: unknown): boolean =>
  error instanceof ApiError && error.problem.status === 404;

const withoutId = (ids: ReadonlySet<string>, userId: string): Set<string> => {
  const next = new Set(ids);
  next.delete(userId);

  return next;
};

export const useFollowRequestActions = () => {
  const queryClient = useQueryClient();
  const toMessage = useProblemMessage();
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const [failure, setFailure] = useState<string>();

  const mutation = useMutation({
    mutationFn: ({ action, userId }: ActionVariables) => {
      const { path, method } = actionRequest(action, userId);

      return apiFetch<void>(path, { method });
    },
    onMutate: ({ userId }) => {
      setFailure(undefined);
      setHidden((current) => new Set(current).add(userId));
    },
    onError: (error, { userId }) => {
      if (!isAlreadyGone(error)) {
        setHidden((current) => withoutId(current, userId));
        setFailure(toMessage(error));
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: followRequestsKey }),
  });

  return {
    hidden,
    failure,
    run: (action: RequestAction, userId: string) => mutation.mutate({ action, userId }),
  };
};
