import { describe, expect, it } from "vitest";
import { suggestionReason, suggestionsPath } from "./suggestions";

describe("suggestionReason", () => {
  it.each([
    [{ peaksInCommon: 3, sameZone: true }, { kind: "peaksAndZone", count: 3 }],
    [{ peaksInCommon: 1, sameZone: false }, { kind: "peaks", count: 1 }],
    [{ peaksInCommon: 0, sameZone: true }, { kind: "zone" }],
    [{ peaksInCommon: 0, sameZone: false }, null],
    [{ peaksInCommon: null, sameZone: null }, null],
  ])("suggestionReason_%o_is_%o", (signals, expected) => {
    expect(suggestionReason({ userId: "u1", ...signals })).toEqual(expected);
  });
});

describe("suggestionsPath", () => {
  it("suggestionsPath_asksForTheBlockSize", () => {
    expect(suggestionsPath()).toBe("social/suggestions?size=5");
  });
});
