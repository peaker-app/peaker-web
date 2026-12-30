import { describe, expect, it } from "vitest";
import type { ChallengeResponse } from "@/types/api";
import { hasStarted, monthValue, needsAltitude, parseMonthValue, splitByMonth } from "./challenges";

const item = (year: number, month: number): ChallengeResponse => ({
  challenge: {
    id: `${year}-${month}`,
    year,
    month,
    startsOn: `${year}-${String(month).padStart(2, "0")}-01`,
    endsOn: `${year}-${String(month).padStart(2, "0")}-28`,
    kind: "Ascents",
    target: 3,
    minAltitudeMeters: null,
  },
  participants: 0,
  me: null,
});

describe("challenges", () => {
  it("parseMonthValue_readsTheMonthInputAndRejectsTheRest", () => {
    expect(parseMonthValue("2027-01")).toEqual({ year: 2027, month: 1 });
    expect(parseMonthValue("2027-13")).toBeUndefined();
    expect(parseMonthValue("enero")).toBeUndefined();
  });

  it("monthValue_formatsInUtc", () => {
    expect(monthValue(new Date(Date.UTC(2027, 0, 31, 23, 0)))).toBe("2027-01");
  });

  it("splitByMonth_separatesThisMonthFromTheNext", () => {
    const { current, upcoming } = splitByMonth([item(2027, 1), item(2027, 2)], new Date(Date.UTC(2027, 0, 15)));

    expect(current.map((entry) => entry.challenge.id)).toEqual(["2027-1"]);
    expect(upcoming.map((entry) => entry.challenge.id)).toEqual(["2027-2"]);
  });

  it("hasStarted_comparesTheFirstDayWithToday", () => {
    expect(hasStarted({ startsOn: "2027-01-01" }, new Date(Date.UTC(2027, 0, 1)))).toBe(true);
    expect(hasStarted({ startsOn: "2027-02-01" }, new Date(Date.UTC(2027, 0, 31)))).toBe(false);
  });

  it("needsAltitude_onlyForPeaksAboveAnAltitude", () => {
    expect(needsAltitude("PeaksAboveAltitude")).toBe(true);
    expect(needsAltitude("NewPeaks")).toBe(false);
  });
});
