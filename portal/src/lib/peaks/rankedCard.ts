import type { PeakCardItem } from "@/components/features/peaks/PeakCard";
import type { MostClimbedPeakResponse, PeakListItemResponse } from "@/types/api";

export const toRankedCard = (
  entry: MostClimbedPeakResponse,
  peak: PeakListItemResponse | undefined,
): PeakCardItem => ({
  ...(peak ?? {
    id: entry.peakId,
    name: entry.peakName,
    altitudeMeters: entry.peakAltitudeMeters,
    countryCode: null,
    region: null,
  }),
  ascentCount: entry.ascentCount,
});
