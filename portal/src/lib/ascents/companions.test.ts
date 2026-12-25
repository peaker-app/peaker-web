import { describe, expect, it } from "vitest";
import type { ProfileCardResponse } from "@/types/api";
import {
  acceptsCompanions,
  companionIdsOnPage,
  companionIdsToSend,
  maxCompanions,
  sameCompanions,
  shownCompanions,
} from "./companions";

const card = (userId: string): ProfileCardResponse => ({
  userId,
  displayName: userId.toUpperCase(),
  slug: userId,
  avatarUrl: null,
  visibility: "Public",
});

describe("companions", () => {
  it("shownCompanions_keepsTheOrderAndSkipsIdsWithoutACard", () => {
    const cards = new Map([["ana", card("ana")], ["luis", card("luis")]]);

    expect(shownCompanions(["luis", "hidden", "ana"], cards).map((shown) => shown.userId)).toEqual(["luis", "ana"]);
  });

  it("shownCompanions_withoutCards_showsNobody", () => {
    expect(shownCompanions(["ana"], undefined)).toEqual([]);
  });

  it("acceptsCompanions_onlyForAudiencesBeyondTheAuthor", () => {
    expect(acceptsCompanions("Public")).toBe(true);
    expect(acceptsCompanions("FollowersOnly")).toBe(true);
    expect(acceptsCompanions("Private")).toBe(false);
  });

  it("companionIdsToSend_joinsTheChosenAndTheKeptWithoutRepeating", () => {
    expect(companionIdsToSend("Public", [card("ana"), card("luis")], ["hidden", "ana"])).toEqual([
      "ana",
      "luis",
      "hidden",
    ]);
  });

  it("companionIdsToSend_forAPrivateAscent_sendsAnEmptyList", () => {
    expect(companionIdsToSend("Private", [card("ana")], ["hidden"])).toEqual([]);
  });

  it("companionIdsToSend_neverExceedsTheMaximum", () => {
    const chosen = Array.from({ length: maxCompanions + 2 }, (_, index) => card(`u${index}`));

    expect(companionIdsToSend("Public", chosen)).toHaveLength(maxCompanions);
  });

  it("sameCompanions_ignoresTheOrder", () => {
    expect(sameCompanions(["a", "b"], ["b", "a"])).toBe(true);
    expect(sameCompanions(["a"], ["a", "b"])).toBe(false);
  });

  it("companionIdsOnPage_collectsEveryIdOnce", () => {
    expect(companionIdsOnPage([{ companionIds: ["a", "b"] }, { companionIds: ["b"] }, {}])).toEqual(["a", "b"]);
  });
});
