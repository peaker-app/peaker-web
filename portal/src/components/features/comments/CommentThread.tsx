"use client";

import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MessageCircleIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { shouldRetry } from "@/hooks/usePagedQuery";
import { useProfileCards } from "@/hooks/useProfileCards";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { Link } from "@/i18n/navigation";
import { apiFetch } from "@/lib/api/client";
import {
  addComment,
  commentsKey,
  commentsPath,
  deleteComment,
  editComment,
  nextCommentsPage,
  type CommentMode,
} from "@/lib/comments/comments";
import type { CommentResponse, PagedResponse } from "@/types/api";
import { CommentForm } from "./CommentForm";
import { CommentItem } from "./CommentItem";

export interface CommentThreadProps {
  ascentId: string;
  mode: CommentMode;
  signInNext?: string;
}

export const commentsSectionId = "comments";

const useComments = (ascentId: string) =>
  useInfiniteQuery({
    queryKey: commentsKey(ascentId),
    queryFn: ({ pageParam }) => apiFetch<PagedResponse<CommentResponse>>(commentsPath(ascentId, pageParam)),
    initialPageParam: 1,
    getNextPageParam: nextCommentsPage,
    retry: shouldRetry,
  });

const useCommentMutations = (ascentId: string, announce: (message: string) => void) => {
  const t = useTranslations("comments.thread");
  const toMessage = useProblemMessage();
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: commentsKey(ascentId) });

  const remove = useMutation({
    mutationFn: deleteComment,
    onSuccess: async () => {
      announce(t("deleted"));
      await refresh();
    },
    onError: (error) => announce(toMessage(error)),
  });

  return {
    add: async (body: string) => {
      await addComment(ascentId, body);
      announce(t("added"));
      await refresh();
    },
    edit: async (commentId: string, body: string) => {
      await editComment(commentId, body);
      announce(t("saved"));
      await refresh();
    },
    remove: (commentId: string) => remove.mutate(commentId),
  };
};

const ThreadSkeleton = () => (
  <ul aria-hidden className="flex flex-col gap-2">
    {Array.from({ length: 2 }, (_, index) => (
      <li key={index}>
        <Skeleton className="h-20 w-full" />
      </li>
    ))}
  </ul>
);

const SignInToComment = ({ signInNext }: { signInNext?: string }) => {
  const t = useTranslations("comments.thread");

  return (
    <p className="text-sm leading-relaxed text-start">
      <Link href={{ pathname: "/login", query: { next: signInNext ?? "/" } }} className="font-medium underline">
        {t("signIn")}
      </Link>
    </p>
  );
};

export const CommentThread = ({ ascentId, mode, signInNext }: CommentThreadProps) => {
  const t = useTranslations("comments.thread");
  const form = useTranslations("comments.form");
  const toMessage = useProblemMessage();
  const [announcement, setAnnouncement] = useState("");
  const query = useComments(ascentId);
  const comments = query.data?.pages.flatMap((page) => page.items) ?? [];
  const total = query.data?.pages.at(-1)?.totalCount ?? 0;
  const { data: authors } = useProfileCards([...new Set(comments.map((comment) => comment.authorId))]);
  const actions = useCommentMutations(ascentId, setAnnouncement);

  return (
    <section id={commentsSectionId} aria-labelledby={`${commentsSectionId}-heading`} className="flex scroll-mt-24 flex-col gap-4">
      <h2 id={`${commentsSectionId}-heading`} className="flex items-center gap-2 text-lg leading-relaxed font-semibold text-start">
        <MessageCircleIcon aria-hidden className="size-5" />
        {t("heading", { count: total })}
      </h2>
      {query.isPending ? <ThreadSkeleton /> : null}
      {query.isError && !query.isFetchNextPageError ? (
        <p role="alert" className="text-sm leading-relaxed text-destructive">{toMessage(query.error)}</p>
      ) : null}
      {query.isSuccess && comments.length === 0 ? (
        <p className="text-sm leading-relaxed text-muted-foreground">{t("empty")}</p>
      ) : null}
      {comments.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {comments.map((comment) => (
            <li key={comment.id}>
              <CommentItem comment={comment} author={authors?.get(comment.authorId)} mode={mode} onEdit={actions.edit} onDelete={actions.remove} />
            </li>
          ))}
        </ul>
      ) : null}
      {query.hasNextPage ? (
        <Button variant="outline" size="sm" className="self-start" disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
          {query.isFetchingNextPage ? t("loadingMore") : t("loadMore")}
        </Button>
      ) : null}
      <p aria-live="polite" className="sr-only">{announcement}</p>
      {mode === "member" ? (
        <CommentForm id={`${commentsSectionId}-new`} label={form("label")} submitLabel={form("submit")} onSubmit={actions.add} />
      ) : (
        <SignInToComment signInNext={signInNext} />
      )}
    </section>
  );
};
