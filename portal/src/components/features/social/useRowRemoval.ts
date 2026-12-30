"use client";

import { type QueryKey, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { ApiError } from "@/lib/api/client";

export interface RowVariables {
  userId: string;
}

export interface RowRemovalOptions<TVariables extends RowVariables> {
  mutationFn: (variables: TVariables) => Promise<unknown>;
  queryKey: QueryKey;
  onRemoved?: (variables: TVariables) => void;
}

const isAlreadyGone = (error: unknown): boolean =>
  error instanceof ApiError && error.problem.status === 404;

const withoutId = (ids: ReadonlySet<string>, userId: string): Set<string> => {
  const next = new Set(ids);
  next.delete(userId);

  return next;
};

const useHiddenRows = () => {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());

  return {
    hidden,
    hide: (userId: string) => setHidden((current) => new Set(current).add(userId)),
    reveal: (userId: string) => setHidden((current) => withoutId(current, userId)),
  };
};

export const useRowRemoval = <TVariables extends RowVariables>({
  mutationFn,
  queryKey,
  onRemoved,
}: RowRemovalOptions<TVariables>) => {
  const queryClient = useQueryClient();
  const toMessage = useProblemMessage();
  const { hidden, hide, reveal } = useHiddenRows();
  const [failure, setFailure] = useState<string>();

  const mutation = useMutation({
    mutationFn,
    onMutate: ({ userId }: TVariables) => {
      setFailure(undefined);
      hide(userId);
    },
    onSuccess: (_result, variables) => onRemoved?.(variables),
    onError: (error, variables) => {
      if (isAlreadyGone(error)) {
        onRemoved?.(variables);
        return;
      }

      reveal(variables.userId);
      setFailure(toMessage(error));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  return { hidden, failure, run: (variables: TVariables) => mutation.mutate(variables) };
};
