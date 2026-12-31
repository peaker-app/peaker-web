"use client";

import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { useRouter } from "@/i18n/navigation";
import { ApiError, apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { hasCode } from "@/lib/api/problem";
import {
  expectedRelationshipAfterFollow,
  followButtonState,
} from "@/lib/social/profileAccess";
import type {
  FollowResultResponse,
  FollowUserRequest,
  Relationship,
  Visibility,
} from "@/types/api";

export interface FollowButtonProps {
  userId: string;
  displayName: string;
  visibility: Visibility;
  relationship: Relationship;
  onFollowed?: () => void;
}

const isStale = (error: unknown): boolean =>
  error instanceof ApiError &&
  (hasCode(error.problem, "Follow.AlreadyExists") ||
    hasCode(error.problem, "Follow.NotFound"));

const follow = (userId: string) =>
  apiFetch<FollowResultResponse>(endpoints.social.follows, {
    method: "POST",
    body: JSON.stringify({ userId } satisfies FollowUserRequest),
  });

const unfollow = (userId: string) =>
  apiFetch<void>(endpoints.social.follow(userId), { method: "DELETE" });

const sendRelationship = async (
  userId: string,
  next: Relationship,
): Promise<FollowResultResponse | undefined> => {
  if (next === "None") {
    await unfollow(userId);
    return undefined;
  }

  return follow(userId);
};

const useFollowMutation = (props: FollowButtonProps) => {
  const router = useRouter();
  const [relationship, setRelationship] = useState(props.relationship);
  const [served, setServed] = useState(props.relationship);

  if (props.relationship !== served) {
    setServed(props.relationship);
    setRelationship(props.relationship);
  }

  const mutation = useMutation<
    FollowResultResponse | undefined,
    Error,
    Relationship,
    Relationship
  >({
    mutationFn: (next) => sendRelationship(props.userId, next),
    onMutate: (next) => {
      const previous = relationship;
      setRelationship(next);

      return previous;
    },
    onSuccess: (result) => {
      if (result) {
        setRelationship(result.status);
        props.onFollowed?.();
      }

      router.refresh();
    },
    onError: (error, _next, previous) => {
      setRelationship(previous ?? props.relationship);

      if (isStale(error)) {
        router.refresh();
      }
    },
  });

  return { relationship, mutation };
};

export const FollowButton = (props: FollowButtonProps) => {
  const t = useTranslations("social.follow");
  const toMessage = useProblemMessage();
  const errorId = useId();
  const [confirming, setConfirming] = useState(false);
  const { relationship, mutation } = useFollowMutation(props);
  const state = followButtonState(relationship, props.visibility);
  const engaged = state === "following" || state === "requested";

  const onClick = () => {
    if (engaged) {
      setConfirming(true);
      return;
    }

    mutation.mutate(expectedRelationshipAfterFollow(props.visibility));
  };

  return (
    <div className="flex flex-col items-center gap-1 md:items-start">
      <Button
        variant={engaged ? "outline" : "primary"}
        onClick={onClick}
        disabled={mutation.isPending}
        aria-describedby={mutation.isError ? errorId : undefined}
      >
        {t(`state.${state}`)}
      </Button>
      <p id={errorId} aria-live="polite" className="text-sm leading-relaxed text-destructive">
        {mutation.isError ? toMessage(mutation.error) : null}
      </p>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t(`confirm.${state === "following" ? "unfollow" : "cancel"}.title`, {
          name: props.displayName,
        })}
        description={t(
          `confirm.${state === "following" ? "unfollow" : "cancel"}.description`,
        )}
        confirmLabel={t(
          `confirm.${state === "following" ? "unfollow" : "cancel"}.action`,
        )}
        onConfirm={() => {
          setConfirming(false);
          mutation.mutate("None");
        }}
      />
    </div>
  );
};
