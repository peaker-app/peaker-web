import "server-only";
import { endpoints } from "@/lib/api/endpoints";
import { serverFetch } from "@/lib/api/server";
import type { PagedResponse, PeakListItemResponse } from "@/types/api";

export const maxPeaksPerRequest = 100;

export const peaksByIdsPath = (ids: readonly string[]): string => {
  const search = new URLSearchParams({ size: String(ids.length) });

  for (const id of ids) {
    search.append("ids", id);
  }

  return `${endpoints.peaks.list}?${search.toString()}`;
};

export const loadPeaksByIds = async (
  ids: readonly string[],
  revalidate: number,
): Promise<ReadonlyMap<string, PeakListItemResponse>> => {
  const unique = [...new Set(ids)].slice(0, maxPeaksPerRequest);

  if (unique.length === 0) {
    return new Map();
  }

  try {
    const page = await serverFetch<PagedResponse<PeakListItemResponse>>(
      peaksByIdsPath(unique),
      { revalidate },
    );

    return new Map(page.items.map((peak) => [peak.id, peak]));
  } catch {
    return new Map();
  }
};
