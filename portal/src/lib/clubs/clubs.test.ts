import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/client";
import type { ClubDetailResponse } from "@/types/api";
import {
  canManage,
  clubFieldOf,
  clubHref,
  clubActivityPath,
  clubMembersPath,
  clubPeakMembersPath,
  clubPeaksPath,
  clubSearchHref,
  clubSearchPath,
  draftFromClub,
  emptyClubDraft,
  isJoinRefused,
  toClubBody,
  unnamedClimbers,
  withVisibility,
} from "./clubs";

const club: ClubDetailResponse = {
  id: "c1",
  slug: "cumbres",
  name: "Cumbres",
  avatarUrl: null,
  visibility: "Public",
  joinPolicy: "Open",
  memberCount: 3,
  isHidden: false,
  description: null,
  myRole: "Owner",
  myStatus: "Active",
  isCardOnly: false,
  totalAscents: 0,
  distinctPeaks: 0,
};

const problem = (status: number, title: string) => new ApiError({ status, title });

describe("withVisibility", () => {
  it("withVisibility_private_forcesRequest", () => {
    expect(withVisibility(emptyClubDraft, "Private")).toMatchObject({ visibility: "Private", joinPolicy: "Request" });
  });

  it("withVisibility_public_keepsThePolicy", () => {
    const draft = { ...emptyClubDraft, joinPolicy: "Request" as const };

    expect(withVisibility(draft, "Public")).toMatchObject({ visibility: "Public", joinPolicy: "Request" });
  });
});

describe("toClubBody", () => {
  it("toClubBody_blankOptionalFields_sendsNull", () => {
    expect(toClubBody({ ...emptyClubDraft, name: "  Cumbres ", slug: " ", description: "  " })).toEqual({
      name: "Cumbres",
      slug: null,
      description: null,
      visibility: "Public",
      joinPolicy: "Open",
    });
  });

  it("toClubBody_filledFields_trimsThem", () => {
    expect(toClubBody({ ...emptyClubDraft, name: "Cumbres", slug: " cumbres ", description: " Hola " })).toMatchObject({
      slug: "cumbres",
      description: "Hola",
    });
  });
});

describe("draftFromClub", () => {
  it("draftFromClub_noDescription_usesAnEmptyString", () => {
    expect(draftFromClub(club)).toEqual({ name: "Cumbres", slug: "cumbres", description: "", visibility: "Public", joinPolicy: "Open" });
  });
});

describe("clubFieldOf", () => {
  it.each([
    ["Club.NameTaken", "name"],
    ["Club.NameInvalid", "name"],
    ["Club.SlugTaken", "slug"],
    ["Club.SlugInvalid", "slug"],
    ["Club.DescriptionTooLong", "description"],
    ["Club.PrivateRequiresRequest", "joinPolicy"],
  ])("clubFieldOf_%s_mapsTo%s", (code, field) => {
    expect(clubFieldOf(problem(409, code))).toBe(field);
  });

  it("clubFieldOf_validationErrors_readsTheCodeKeys", () => {
    expect(clubFieldOf(new ApiError({ status: 400, errors: { "Club.SlugInvalid": ["x"] } }))).toBe("slug");
  });

  it("clubFieldOf_unrelatedError_hasNoField", () => {
    expect(clubFieldOf(problem(404, "Club.NotFound"))).toBeUndefined();
    expect(clubFieldOf(new Error("boom"))).toBeUndefined();
  });
});

describe("isJoinRefused", () => {
  it("isJoinRefused_joinNotAllowed_isTrue", () => {
    expect(isJoinRefused(problem(403, "Club.JoinNotAllowed"))).toBe(true);
  });

  it("isJoinRefused_otherErrors_isFalse", () => {
    expect(isJoinRefused(problem(409, "Club.AlreadyMember"))).toBe(false);
    expect(isJoinRefused(new Error("boom"))).toBe(false);
  });
});

describe("canManage", () => {
  it.each([
    ["Owner", true],
    ["Admin", true],
    ["Member", false],
    [null, false],
    [undefined, false],
  ] as const)("canManage_%s_is%s", (role, expected) => {
    expect(canManage(role)).toBe(expected);
  });
});

describe("paths", () => {
  it("clubSearchPath_emptyTerm_omitsTheQuery", () => {
    expect(clubSearchPath("", 1)).toBe("social/clubs/search?page=1&size=20");
  });

  it("clubSearchPath_term_includesIt", () => {
    expect(clubSearchPath("pico", 2)).toBe("social/clubs/search?q=pico&page=2&size=20");
  });

  it("clubMembersPath_pages", () => {
    expect(clubMembersPath("c1", 3)).toBe("social/clubs/c1/members?page=3&size=20");
  });

  it("clubPeaksPath_pagesBy24", () => {
    expect(clubPeaksPath("c1", 2)).toBe("social/clubs/c1/peaks?page=2&size=24");
  });

  it("clubPeakMembersPath_pagesBy50", () => {
    expect(clubPeakMembersPath("c1", "p1", 1)).toBe("social/clubs/c1/peaks/p1/members?page=1&size=50");
  });

  it("clubActivityPath_addsTheCursorAfterTheSize", () => {
    expect(clubActivityPath("c1")).toBe("social/clubs/c1/activity?size=20");
    expect(clubActivityPath("c1", "abc")).toBe("social/clubs/c1/activity?size=20&cursor=abc");
  });

  it("unnamedClimbers_neverGoesBelowZero", () => {
    expect(unnamedClimbers(5, 3)).toBe(2);
    expect(unnamedClimbers(2, 3)).toBe(0);
  });

  it("clubHref_usesTheSlug", () => {
    expect(clubHref(club)).toBe("/clubs/cumbres");
  });

  it.each([
    [{ q: "", page: 1 }, "/clubs"],
    [{ q: "pico", page: 1 }, "/clubs?q=pico"],
    [{ q: "pico", page: 3 }, "/clubs?q=pico&page=3"],
    [{ q: "", page: 2 }, "/clubs?page=2"],
  ])("clubSearchHref_%o_is%s", (query, href) => {
    expect(clubSearchHref(query)).toBe(href);
  });
});
