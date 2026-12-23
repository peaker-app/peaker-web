import { ApiError, apiFetch, buildQuery } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { hasCode } from "@/lib/api/problem";
import type { CommentBodyRequest, CommentResponse, PagedResponse } from "@/types/api";

export const maxCommentLength = 1000;

export const commentsPageSize = 20;

export type CommentMode = "anonymous" | "member";

export type CommentFailure = "empty" | "tooLong" | "rateLimited";

export const commentsKey = (ascentId: string) => ["social", "comments", ascentId] as const;

export const commentsPath = (ascentId: string, page: number): string =>
  `${endpoints.social.comments(ascentId)}${buildQuery({ page, size: commentsPageSize })}`;

export const nextCommentsPage = (last: PagedResponse<CommentResponse>): number | undefined =>
  last.page * last.size < last.totalCount ? last.page + 1 : undefined;

export const isOwnComment = (comment: CommentResponse): boolean => comment.canEdit || comment.isHidden;

const failureCodes: [string, CommentFailure][] = [
  ["Comment.BodyEmpty", "empty"],
  ["Comment.BodyTooLong", "tooLong"],
  ["Comment.RateLimited", "rateLimited"],
];

export const commentFailureOf = (error: unknown): CommentFailure | undefined => {
  if (!(error instanceof ApiError)) {
    return undefined;
  }

  const match = failureCodes.find(([code]) => hasCode(error.problem, code));

  return match?.[1] ?? (error.problem.status === 429 ? "rateLimited" : undefined);
};

const bodyOf = (body: string): string => JSON.stringify({ body: body.trim() } satisfies CommentBodyRequest);

export const addComment = (ascentId: string, body: string) =>
  apiFetch<CommentResponse>(endpoints.social.comments(ascentId), { method: "POST", body: bodyOf(body) });

export const editComment = (commentId: string, body: string) =>
  apiFetch<void>(endpoints.social.comment(commentId), { method: "PUT", body: bodyOf(body) });

export const deleteComment = (commentId: string) =>
  apiFetch<void>(endpoints.social.comment(commentId), { method: "DELETE" });
