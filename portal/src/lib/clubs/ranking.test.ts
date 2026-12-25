import { describe, expect, it } from "vitest";
import {
  clubRankingKey,
  clubRankingPath,
  defaultRankingFilter,
  isRankingMetric,
  isRankingPeriod,
} from "./ranking";

describe("club ranking helpers", () => {
  it("builds the ranking path with the filter and page size", () => {
    expect(clubRankingPath("c1", { metric: "Ascents", period: "AllTime", page: 3 })).toBe(
      "social/clubs/c1/ranking?metric=Ascents&period=AllTime&page=3&size=20",
    );
  });

  it("keys each filter apart under the club", () => {
    expect(clubRankingKey("c1", defaultRankingFilter)).toEqual(["social", "club-ranking", "c1", "DistinctPeaks", "Year", 1]);
  });

  it("recognises only the known metrics and periods", () => {
    expect(isRankingMetric("AltitudeMeters")).toBe(true);
    expect(isRankingMetric("Elevation")).toBe(false);
    expect(isRankingPeriod("AllTime")).toBe(true);
    expect(isRankingPeriod("Season")).toBe(false);
  });
});
