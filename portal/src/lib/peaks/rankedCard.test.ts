import { describe, expect, it } from "vitest";
import type { MostClimbedPeakResponse, PeakListItemResponse } from "@/types/api";
import { toRankedCard } from "./rankedCard";

const entry: MostClimbedPeakResponse = {
  peakId: "peak-1",
  peakName: "Aneto",
  peakAltitudeMeters: 3404,
  ascentCount: 7,
};

const catalogPeak: PeakListItemResponse = {
  id: "peak-1",
  name: "Aneto",
  altitudeMeters: 3404,
  altitudeSource: "Wikidata",
  prominenceMeters: 2812,
  latitude: 42.63,
  longitude: 0.65,
  countryCode: "ES",
  region: "Huesca",
  imageUrl: "https://commons.wikimedia.org/wiki/Special:FilePath/Aneto.jpg",
  imageAuthor: null,
  imageLicense: null,
};

describe("toRankedCard", () => {
  it("toRankedCard_withTheCatalogPeak_usesItsImageAndPlaceAndKeepsTheCount", () => {
    expect(toRankedCard(entry, catalogPeak)).toMatchObject({
      imageUrl: catalogPeak.imageUrl,
      countryCode: "ES",
      ascentCount: 7,
    });
  });

  it("toRankedCard_withoutTheCatalogPeak_fallsBackToTheRankingSnapshot", () => {
    expect(toRankedCard(entry, undefined)).toEqual({
      id: "peak-1",
      name: "Aneto",
      altitudeMeters: 3404,
      countryCode: null,
      region: null,
      ascentCount: 7,
    });
  });
});
