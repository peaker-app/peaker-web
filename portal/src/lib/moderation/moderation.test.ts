import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import type { ModerationDecisionPayload, NotificationResponse } from "@/types/api";
import { invalidNoticeFields, noticeSchema, toNoticeRequest, type NoticeValues } from "./notices";
import {
  decisionTargetHref,
  notificationsPath,
  toModerationDecisions,
} from "./notifications";
import { fileReport, toReportRequest } from "./reports";

const decision: ModerationDecisionPayload = {
  targetType: "Ascent",
  targetId: "a1",
  ascentId: null,
  action: "Hide",
  reason: "Spam",
  statement: "Publicidad de una tienda.",
  origin: "UserReport",
  decidedAtUtc: "2026-12-23T10:00:00Z",
};

const notification = (overrides: Partial<NotificationResponse> = {}): NotificationResponse => ({
  id: "n1",
  type: "ModerationDecision",
  actorId: null,
  subjectType: "Ascent",
  subjectId: "a1",
  payload: decision,
  createdAtUtc: "2026-12-23T10:00:00Z",
  readAtUtc: null,
  ...overrides,
});

const validNotice: NoticeValues = {
  name: " Lucía Gil ",
  email: " lucia@correo.es ",
  contentUrl: "https://peaker.es/es/ascents/a1",
  reason: "IntellectualProperty",
  explanation: " La foto es mía. ",
  goodFaith: true,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("reports", () => {
  it("toReportRequest_photo_sendsItsAscentAndTrimsTheDetails", () => {
    expect(toReportRequest({ type: "Photo", id: "p1", ascentId: "a1" }, "Spam", "  tienda  ")).toEqual({
      targetType: "Photo",
      targetId: "p1",
      ascentId: "a1",
      reason: "Spam",
      details: "tienda",
    });
  });

  it("toReportRequest_blankDetails_sendsNull", () => {
    expect(toReportRequest({ type: "Profile", id: "u1" }, "Other", "   ")).toMatchObject({
      ascentId: null,
      details: null,
    });
  });

  it.each([
    [202, {}, "filed"],
    [409, { title: "Report.AlreadyFiled" }, "alreadyFiled"],
    [429, { title: "Report.RateLimited" }, "rateLimited"],
  ])("fileReport_status%s_returnsTheOutcome", async (status, body, expected) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status })));

    await expect(fileReport({ type: "Ascent", id: "a1" }, "Spam", "")).resolves.toBe(expected);
  });

  it("fileReport_targetGone_throwsTheProblem", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ title: "Report.TargetNotFound" }), { status: 404 })),
    );

    await expect(fileReport({ type: "Ascent", id: "a1" }, "Spam", "")).rejects.toBeInstanceOf(ApiError);
  });
});

describe("notices", () => {
  it("noticeSchema_validNotice_passes", () => {
    expect(noticeSchema.safeParse(validNotice).success).toBe(true);
  });

  it.each([
    ["contentUrl", "ftp://peaker.es/x", "invalid"],
    ["email", "lucia", "invalid"],
    ["explanation", "", "required"],
    ["explanation", "x".repeat(2001), "tooLong"],
    ["goodFaith", false, "required"],
  ])("noticeSchema_bad_%s_reportsTheKind", (field, value, kind) => {
    const result = noticeSchema.safeParse({ ...validNotice, [field]: value });

    expect(result.success).toBe(false);
    expect(result.error?.issues.find((issue) => issue.path[0] === field)?.message).toBe(kind);
  });

  it("toNoticeRequest_trimsTheFieldsAndAddsTheLocale", () => {
    expect(toNoticeRequest(validNotice, "fr")).toEqual({
      name: "Lucía Gil",
      email: "lucia@correo.es",
      contentUrl: "https://peaker.es/es/ascents/a1",
      reason: "IntellectualProperty",
      explanation: "La foto es mía.",
      goodFaith: true,
      locale: "fr",
    });
  });

  it("invalidNoticeFields_validationProblem_mapsTheServerKeysToFields", () => {
    const error = new ApiError({ status: 400, errors: { contentUrl: ["x"], Email: ["y"], locale: ["z"] } });

    expect(invalidNoticeFields(error)).toEqual(["email", "contentUrl"]);
  });

  it("invalidNoticeFields_anyOtherError_isEmpty", () => {
    expect(invalidNoticeFields(new ApiError({ status: 429 }))).toEqual([]);
    expect(invalidNoticeFields(new Error("offline"))).toEqual([]);
  });
});

describe("notifications", () => {
  it("notificationsPath_withCursor_asksForTheNextPage", () => {
    expect(notificationsPath("abc")).toBe("social/notifications?size=20&cursor=abc");
    expect(notificationsPath(null)).toBe("social/notifications?size=20");
  });

  it("toModerationDecisions_keepsOnlyWellFormedModerationDecisions", () => {
    const entries = toModerationDecisions([
      notification(),
      notification({ id: "n2", type: "FollowRequested" }),
      notification({ id: "n3", payload: { ...decision, reason: "Unknown" } }),
      notification({ id: "n4", payload: null }),
    ]);

    expect(entries).toEqual([{ id: "n1", createdAtUtc: "2026-12-23T10:00:00Z", decision }]);
  });

  it.each([
    [{ targetType: "Ascent", targetId: "a1", ascentId: null }, "/dashboard/ascents/a1"],
    [{ targetType: "Photo", targetId: "p1", ascentId: "a2" }, "/dashboard/ascents/a2"],
    [{ targetType: "Photo", targetId: "p1", ascentId: null }, undefined],
    [{ targetType: "Profile", targetId: "u1", ascentId: null }, "/dashboard/settings/profile"],
    [{ targetType: "Comment", targetId: "c1", ascentId: "a3" }, "/ascents/a3#comments"],
    [{ targetType: "Comment", targetId: "c1", ascentId: null }, undefined],
  ] as const)("decisionTargetHref_%o", (target, expected) => {
    expect(decisionTargetHref({ ...decision, ...target })).toBe(expected);
  });
});
