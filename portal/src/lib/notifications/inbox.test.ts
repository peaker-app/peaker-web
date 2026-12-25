import { describe, expect, it } from "vitest";
import type { NotificationResponse } from "@/types/api";
import { isUnread, socialNotificationHref, toInboxEntries, type SocialNotification } from "./inbox";

const notification = (type: string, payload: unknown, overrides: Partial<NotificationResponse> = {}): NotificationResponse => ({
  id: `n-${type}`,
  type,
  actorId: "u2",
  subjectType: "User",
  subjectId: "s1",
  payload,
  createdAtUtc: "2026-12-24T10:00:00Z",
  readAtUtc: null,
  ...overrides,
});

const social = (overrides: Partial<SocialNotification>): SocialNotification => ({
  kind: "social",
  id: "n1",
  type: "NewFollower",
  actorId: "u2",
  subjectId: "s1",
  createdAtUtc: "2026-12-24T10:00:00Z",
  readAtUtc: null,
  ...overrides,
});

describe("toInboxEntries", () => {
  it("toInboxEntries_keepsEverySocialTypeWithAValidPayload", () => {
    const entries = toInboxEntries([
      notification("FollowRequested", {}),
      notification("NewFollower", {}),
      notification("FollowAccepted", {}),
      notification("KudoReceived", { peakName: "Aneto" }, { subjectId: "a1" }),
      notification("CommentReceived", { peakName: "Aneto", ascentId: "a1" }),
      notification("ClubJoinRequested", { clubName: "Cumbres", clubSlug: "cumbres" }),
      notification("ClubInvitation", { clubName: "Cumbres", clubSlug: "cumbres" }),
      notification("CompanionTagged", { peakName: "Aneto" }, { subjectId: "a2" }),
    ]);

    expect(entries.map((entry) => entry.kind === "social" && entry.type)).toEqual([
      "FollowRequested",
      "NewFollower",
      "FollowAccepted",
      "KudoReceived",
      "CommentReceived",
      "ClubJoinRequested",
      "ClubInvitation",
      "CompanionTagged",
    ]);
    expect(entries[3]).toMatchObject({ peakName: "Aneto", ascentId: "a1" });
    expect(entries[7]).toMatchObject({ peakName: "Aneto", ascentId: "a2" });
  });

  it("toInboxEntries_dropsUnknownTypesBrokenPayloadsAndMissingActors", () => {
    expect(
      toInboxEntries([
        notification("Mystery", {}),
        notification("KudoReceived", { peak: "Aneto" }),
        notification("CommentReceived", { peakName: "Aneto" }),
        notification("ClubInvitation", { clubName: "Cumbres" }),
        notification("NewFollower", {}, { actorId: null }),
      ]),
    ).toEqual([]);
  });

  it("toInboxEntries_keepsModerationDecisionsWithTheirReadState", () => {
    const [entry] = toInboxEntries([
      notification(
        "ModerationDecision",
        {
          targetType: "Ascent",
          targetId: "a1",
          ascentId: null,
          action: "Hide",
          reason: "Spam",
          statement: "x",
          origin: "OwnInitiative",
          decidedAtUtc: "2026-12-24T10:00:00Z",
        },
        { actorId: null, readAtUtc: "2026-12-24T11:00:00Z" },
      ),
    ]);

    expect(entry).toMatchObject({ kind: "moderation", readAtUtc: "2026-12-24T11:00:00Z" });
    expect(isUnread(entry!)).toBe(false);
  });
});

describe("socialNotificationHref", () => {
  it.each([
    [social({ type: "FollowRequested" }), "ana", "/dashboard/requests"],
    [social({ type: "NewFollower" }), "ana", "/climbers/ana"],
    [social({ type: "FollowAccepted" }), "ana", "/climbers/ana"],
    [social({ type: "NewFollower" }), undefined, undefined],
    [social({ type: "KudoReceived", ascentId: "a1" }), "ana", "/dashboard/ascents/a1"],
    [social({ type: "CommentReceived", ascentId: "a1" }), "ana", "/dashboard/ascents/a1#comments"],
    [social({ type: "ClubJoinRequested", clubSlug: "cumbres" }), "ana", "/dashboard/clubs/cumbres/members"],
    [social({ type: "ClubInvitation", clubSlug: "cumbres" }), "ana", "/dashboard/clubs"],
    [social({ type: "CompanionTagged", ascentId: "a2" }), "ana", "/ascents/a2"],
  ])("socialNotificationHref_%#", (entry, slug, href) => {
    expect(socialNotificationHref(entry, slug)).toBe(href);
  });
});
