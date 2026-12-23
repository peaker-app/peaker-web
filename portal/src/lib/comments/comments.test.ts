import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/client";
import type { CommentResponse } from "@/types/api";
import { commentFailureOf, commentsPath, isOwnComment, nextCommentsPage } from "./comments";

const comment = (overrides: Partial<CommentResponse>): CommentResponse => ({
  id: "c1",
  ascentId: "a1",
  authorId: "u1",
  body: "Hola",
  createdAtUtc: "2026-12-23T10:00:00Z",
  editedAtUtc: null,
  isHidden: false,
  canDelete: false,
  canEdit: false,
  ...overrides,
});

describe("comments", () => {
  it("commentsPath_asksForTheRequestedPage", () => {
    expect(commentsPath("a1", 2)).toBe("social/ascents/a1/comments?page=2&size=20");
  });

  it.each([
    [{ page: 1, size: 20, totalCount: 21 }, 2],
    [{ page: 2, size: 20, totalCount: 21 }, undefined],
    [{ page: 1, size: 20, totalCount: 20 }, undefined],
  ])("nextCommentsPage_%o", (page, expected) => {
    expect(nextCommentsPage({ items: [], totalPages: 0, ...page })).toBe(expected);
  });

  it("isOwnComment_editableOrHiddenMeansItIsYours", () => {
    expect(isOwnComment(comment({ canEdit: true }))).toBe(true);
    expect(isOwnComment(comment({ isHidden: true, canDelete: true }))).toBe(true);
    expect(isOwnComment(comment({ canDelete: true }))).toBe(false);
  });

  it.each([
    [new ApiError({ status: 400, title: "Comment.BodyEmpty" }), "empty"],
    [new ApiError({ status: 400, title: "Comment.BodyTooLong" }), "tooLong"],
    [new ApiError({ status: 429, title: "Comment.RateLimited" }), "rateLimited"],
    [new ApiError({ status: 429 }), "rateLimited"],
    [new ApiError({ status: 404, title: "Social.AscentNotFound" }), undefined],
    [new Error("offline"), undefined],
  ])("commentFailureOf_%#", (error, expected) => {
    expect(commentFailureOf(error)).toBe(expected);
  });
});
