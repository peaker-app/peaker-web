import { describe, expect, it } from "vitest";
import { featuredPeaksPath } from "./featuredPeaks";

describe("featuredPeaksPath", () => {
  it.each([
    ["es", "ES"],
    ["fr", "FR"],
    ["zh", "CN"],
  ] as const)(
    "featuredPeaksPath_%s_narrowsToTheCountryOfTheLanguage",
    (locale, country) => {
      expect(featuredPeaksPath(locale, "peaks")).toBe(
        `peaks?page=1&size=6&sort=altitude-desc&country=${country}`,
      );
    },
  );

  it.each(["en", "ar"] as const)(
    "featuredPeaksPath_%s_hasNoCountrySoItShowsTheWorldsHighest",
    (locale) => {
      expect(featuredPeaksPath(locale, "peaks")).toBe(
        "peaks?page=1&size=6&sort=altitude-desc",
      );
    },
  );
});
