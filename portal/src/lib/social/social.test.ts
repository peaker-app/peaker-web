import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/client";
import type { PublicProfileResponse } from "@/types/api";
import { isAlreadyBlocked, profileActionsFor } from "./blocks";
import { kudoModeFor, kudosListPath, toggled } from "./kudos";
import {
  climberSearchHref,
  isSearchable,
  parseClimberSearch,
} from "./climberSearch";
import {
  actionRequest,
  badgeCount,
  parseRequestsTab,
  requestsPathFor,
  requestsTabHref,
} from "./followRequests";
import {
  cardsById,
  cardsPath,
  expectedRelationshipAfterFollow,
  followButtonState,
  isFullProfile,
  slugHandle,
  toProfileCard,
} from "./profileAccess";

const profile: PublicProfileResponse = {
  userId: "u1",
  displayName: "Ana",
  slug: "ana",
  bio: null,
  avatarUrl: null,
  countryCode: null,
  visibility: "Private",
  stats: null,
};

describe("profileAccess", () => {
  it("isFullProfile_withoutStats_isTheClosedCard", () => {
    expect(isFullProfile(profile)).toBe(false);
  });

  it("isFullProfile_withStats_isTheFullProfile", () => {
    expect(
      isFullProfile({
        ...profile,
        stats: {
          totalAscents: 0,
          distinctPeaks: 0,
          highestAltitudeMeters: 0,
          highestPeakId: null,
          highestPeakName: null,
          lastAscentDate: null,
        },
      }),
    ).toBe(true);
  });

  it.each([
    ["Following", "Public", "following"],
    ["Requested", "Private", "requested"],
    ["None", "Public", "follow"],
    ["None", "Private", "request"],
    ["FollowsYou", "Private", "request"],
    ["FollowsYou", "Public", "follow"],
  ] as const)(
    "followButtonState_%s_on_%s_is_%s",
    (relationship, visibility, expected) => {
      expect(followButtonState(relationship, visibility)).toBe(expected);
    },
  );

  it("expectedRelationshipAfterFollow_privateProfile_isARequest", () => {
    expect(expectedRelationshipAfterFollow("Private")).toBe("Requested");
    expect(expectedRelationshipAfterFollow("Public")).toBe("Following");
  });

  it("toProfileCard_keepsOnlyTheMinimalCard", () => {
    expect(toProfileCard(profile)).toEqual({
      userId: "u1",
      displayName: "Ana",
      slug: "ana",
      avatarUrl: null,
      visibility: "Private",
    });
  });

  it("cardsPath_repeatsTheIdsParameterWithoutDuplicates", () => {
    expect(cardsPath("profiles/cards", ["a", "b", "a"])).toBe(
      "profiles/cards?ids=a&ids=b",
    );
  });

  it("cardsById_indexesByUserId", () => {
    const card = toProfileCard(profile);

    expect(cardsById([card]).get("u1")).toBe(card);
  });

  it("slugHandle_prefixesTheSlug", () => {
    expect(slugHandle("ana")).toBe("@ana");
  });
});

describe("climberSearch", () => {
  it("parseClimberSearch_trimsAndCapsTheTerm", () => {
    expect(parseClimberSearch({ q: `  ${"a".repeat(70)}  ` }).q).toHaveLength(60);
  });

  it("parseClimberSearch_invalidPage_fallsBackToTheFirst", () => {
    expect(parseClimberSearch({ q: "ana", page: "abc" })).toEqual({ q: "ana", page: 1 });
    expect(parseClimberSearch({ page: ["3", "4"] })).toEqual({ q: "", page: 3 });
  });

  it("isSearchable_needsTwoCharacters", () => {
    expect(isSearchable(" a ")).toBe(false);
    expect(isSearchable("an")).toBe(true);
  });

  it("climberSearchHref_omitsDefaults", () => {
    expect(climberSearchHref({ q: "", page: 1 })).toBe("/climbers");
    expect(climberSearchHref({ q: "ana", page: 1 })).toBe("/climbers?q=ana");
    expect(climberSearchHref({ q: "ana", page: 2 })).toBe("/climbers?q=ana&page=2");
  });
});

describe("followRequests", () => {
  it("parseRequestsTab_onlySentIsSent", () => {
    expect(parseRequestsTab("sent")).toBe("sent");
    expect(parseRequestsTab(["sent"])).toBe("sent");
    expect(parseRequestsTab("other")).toBe("received");
    expect(parseRequestsTab(undefined)).toBe("received");
  });

  it("requestsPathFor_matchesTheController", () => {
    expect(requestsPathFor("received")).toBe("social/follow-requests");
    expect(requestsPathFor("sent")).toBe("social/follow-requests/sent");
  });

  it("requestsTabHref_keepsTheDefaultTabClean", () => {
    expect(requestsTabHref("received")).toBe("/dashboard/requests");
    expect(requestsTabHref("sent")).toBe("/dashboard/requests?tab=sent");
  });

  it("actionRequest_mapsEachActionToItsEndpoint", () => {
    expect(actionRequest("accept", "u2")).toEqual({
      path: "social/follow-requests/u2/accept",
      method: "POST",
    });
    expect(actionRequest("reject", "u2")).toEqual({
      path: "social/follow-requests/u2/reject",
      method: "POST",
    });
    expect(actionRequest("cancel", "u2")).toEqual({
      path: "social/follows/u2",
      method: "DELETE",
    });
  });

  it("badgeCount_capsAtNinePlus", () => {
    expect(badgeCount(9)).toBe("9");
    expect(badgeCount(10)).toBe("9+");
  });
});

describe("blocks", () => {
  it("profileActionsFor_followsYou_offersToRemoveTheFollowerBeforeBlockingAndReporting", () => {
    expect(profileActionsFor("FollowsYou")).toEqual(["removeFollower", "block", "report"]);
  });

  it("profileActionsFor_anyOtherRelationship_offersToBlockAndReport", () => {
    expect(profileActionsFor("None")).toEqual(["block", "report"]);
    expect(profileActionsFor("Following")).toEqual(["block", "report"]);
    expect(profileActionsFor("Requested")).toEqual(["block", "report"]);
  });

  it("isAlreadyBlocked_recognisesOnlyTheConflictOfAnExistingBlock", () => {
    expect(isAlreadyBlocked(new ApiError({ status: 409, title: "Block.AlreadyExists" }))).toBe(true);
    expect(isAlreadyBlocked(new ApiError({ status: 404, title: "Social.UserNotFound" }))).toBe(false);
    expect(isAlreadyBlocked(new Error("Block.AlreadyExists"))).toBe(false);
  });
});

describe("kudos", () => {
  it("kudoModeFor_dependsOnWhoIsLooking", () => {
    expect(kudoModeFor("owner", undefined)).toBe("anonymous");
    expect(kudoModeFor("owner", "owner")).toBe("own");
    expect(kudoModeFor("owner", "someone")).toBe("member");
  });

  it("toggled_flipsTheKudoAndMovesTheCount", () => {
    expect(toggled({ count: 2, hasKudoed: false })).toEqual({ count: 3, hasKudoed: true });
    expect(toggled({ count: 3, hasKudoed: true })).toEqual({ count: 2, hasKudoed: false });
  });

  it("kudosListPath_pagesByTwenty", () => {
    expect(kudosListPath("a1", 2)).toBe("social/ascents/a1/kudos?page=2&size=20");
  });
});
