import { afterEach, describe, expect, it, vi } from "vitest";

const serverFetch = vi.fn();

vi.mock("@/lib/api/server", () => ({
  serverFetch: (path: string, options: unknown) => serverFetch(path, options),
}));

const { loadPeaksByIds, peaksByIdsPath } = await import("./loadPeaksByIds");

afterEach(() => {
  vi.clearAllMocks();
});

describe("peaksByIdsPath", () => {
  it("peaksByIdsPath_repeatsTheIdsParameterAndSizesThePageToFit", () => {
    expect(peaksByIdsPath(["a", "b"])).toBe("peaks?size=2&ids=a&ids=b");
  });
});

describe("loadPeaksByIds", () => {
  it("loadPeaksByIds_noIds_doesNotCallTheGateway", async () => {
    await expect(loadPeaksByIds([], 60)).resolves.toEqual(new Map());
    expect(serverFetch).not.toHaveBeenCalled();
  });

  it("loadPeaksByIds_repeatedIds_asksForEachPeakOnceAndIndexesThemById", async () => {
    serverFetch.mockResolvedValue({ items: [{ id: "a", name: "Aneto" }] });

    const peaks = await loadPeaksByIds(["a", "a"], 60);

    expect(serverFetch).toHaveBeenCalledWith("peaks?size=1&ids=a", { revalidate: 60 });
    expect(peaks.get("a")).toMatchObject({ name: "Aneto" });
  });

  it("loadPeaksByIds_gatewayFailure_degradesToNoPeaks", async () => {
    serverFetch.mockRejectedValue(new Error("down"));

    await expect(loadPeaksByIds(["a"], 60)).resolves.toEqual(new Map());
  });
});
