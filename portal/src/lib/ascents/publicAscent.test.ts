import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import type { AscentResponse, PublicProfileResponse } from "@/types/api";

const serverFetch = vi.fn();

vi.mock("@/lib/api/server", () => ({
  serverFetch: (path: string, options?: unknown) => serverFetch(path, options),
}));

vi.mock("next-intl/server", async () => {
  const { serverIntlDouble } = await import("@/test/serverIntl");

  return {
    getTranslations: ({ namespace }: { namespace: string }) =>
      serverIntlDouble.getTranslations(namespace),
  };
});

const { loadPublicAscent, loadPublicAscentData, publicAscentMetadata } = await import(
  "./publicAscent"
);

const ascent: AscentResponse = {
  id: "a1",
  userId: "u1",
  peakId: "p1",
  peakName: "Aneto",
  peakAltitudeMeters: 3404,
  ascentDate: "2026-07-20",
  visibility: "FollowersOnly",
  companions: null,
  routeNotes: null,
  conditions: { snow: null, wind: null, trail: null },
  photos: [],
  companionIds: [],
};

const author: PublicProfileResponse = {
  userId: "u1",
  displayName: "Ana",
  slug: "ana",
  bio: null,
  avatarUrl: null,
  countryCode: null,
  visibility: "Private",
  stats: null,
};

const notFound = () => new ApiError({ status: 404, title: "Ascent.NotFound" });

const respond = (byPath: Record<string, unknown>) =>
  serverFetch.mockImplementation((path: string) =>
    path in byPath ? Promise.resolve(byPath[path]) : Promise.reject(new Error(`unexpected ${path}`)),
  );

afterEach(() => {
  vi.clearAllMocks();
});

describe("publicAscent", () => {
  it("loadPublicAscent_viewer_asksWithTheTokenAndNoCache", async () => {
    serverFetch.mockResolvedValue(ascent);

    await expect(loadPublicAscent("a1", "viewer")).resolves.toBe(ascent);
    expect(serverFetch).toHaveBeenCalledWith("ascents/a1", { authenticated: true });
  });

  it("loadPublicAscent_anonymous_isCachedForFiveMinutes", async () => {
    serverFetch.mockResolvedValue(ascent);

    await loadPublicAscent("a1", "anonymous");

    expect(serverFetch).toHaveBeenCalledWith("ascents/a1", { revalidate: 300 });
  });

  it("loadPublicAscent_notFound_isUndefined", async () => {
    serverFetch.mockRejectedValue(notFound());

    await expect(loadPublicAscent("a1", "viewer")).resolves.toBeUndefined();
  });

  it("loadPublicAscent_otherFailure_propagates", async () => {
    serverFetch.mockRejectedValue(new ApiError({ status: 503 }));

    await expect(loadPublicAscent("a1", "anonymous")).rejects.toBeInstanceOf(ApiError);
  });

  it("loadPublicAscentData_viewer_asksForTheAuthorWithTheTokenToo", async () => {
    respond({ "ascents/a1": ascent, "profiles/u1": author, "peaks/p1": undefined });

    const data = await loadPublicAscentData("a1", "viewer");

    expect(data?.author).toBe(author);
    expect(serverFetch).toHaveBeenCalledWith("profiles/u1", { authenticated: true });
  });

  it("loadPublicAscentData_authorAndPeakFailing_stillRendersTheAscent", async () => {
    respond({ "ascents/a1": ascent });

    await expect(loadPublicAscentData("a1", "anonymous")).resolves.toEqual({
      ascent,
      author: undefined,
      peak: undefined,
      kudos: null,
    });
  });

  it("loadPublicAscentData_carriesTheKudoSummaryWithTheSameAudience", async () => {
    respond({
      "ascents/a1": ascent,
      "profiles/u1": author,
      "social/ascents/a1/kudos?page=1&size=1": { count: 3, hasKudoed: true, users: { items: [] } },
    });

    const data = await loadPublicAscentData("a1", "viewer");

    expect(data?.kudos).toEqual({ count: 3, hasKudoed: true });
    expect(serverFetch).toHaveBeenCalledWith("social/ascents/a1/kudos?page=1&size=1", { authenticated: true });
  });

  it("loadPublicAscentData_hiddenAscent_isUndefined", async () => {
    serverFetch.mockRejectedValue(notFound());

    await expect(loadPublicAscentData("a1", "viewer")).resolves.toBeUndefined();
  });

  it("publicAscentMetadata_viewerVariant_keepsTheCanonicalButIsNotIndexed", async () => {
    respond({ "ascents/a1": ascent, "profiles/u1": author });

    const metadata = await publicAscentMetadata("en", "a1", "viewer");

    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(metadata.alternates?.canonical).toMatch(/\/en\/ascents\/a1$/);
  });

  it("publicAscentMetadata_anonymousVariant_isIndexable", async () => {
    respond({ "ascents/a1": { ...ascent, visibility: "Public" }, "profiles/u1": author });

    const metadata = await publicAscentMetadata("en", "a1", "anonymous");

    expect(metadata.robots).toBeUndefined();
  });

  it("publicAscentMetadata_hiddenAscent_isNotIndexed", async () => {
    serverFetch.mockRejectedValue(notFound());

    await expect(publicAscentMetadata("en", "a1", "anonymous")).resolves.toEqual({
      robots: { index: false, follow: false },
    });
  });
});
