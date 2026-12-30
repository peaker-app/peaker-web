import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import type { PublicProfileResponse } from "@/types/api";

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

const { fetchOptionsFor, loadClimberProfile, loadRelationshipSummary } = await import(
  "./climberProfile"
);
const { climberMetadata } = await import("./climberMetadata");
const { loadCards, loadFollowList, parsePage } = await import("./followList");

const profile: PublicProfileResponse = {
  userId: "u1",
  displayName: "Ana",
  slug: "ana",
  bio: null,
  avatarUrl: null,
  countryCode: null,
  visibility: "Public",
  stats: null,
};

const notFound = () => new ApiError({ status: 404, title: "Profile.NotFound" });

afterEach(() => {
  vi.clearAllMocks();
});

describe("climberProfile", () => {
  it("fetchOptionsFor_viewer_sendsTheTokenWithoutCaching", () => {
    expect(fetchOptionsFor("viewer")).toEqual({ authenticated: true });
    expect(fetchOptionsFor("anonymous")).toEqual({ revalidate: 300 });
  });

  it("loadClimberProfile_notFound_isUndefined", async () => {
    serverFetch.mockRejectedValue(notFound());

    await expect(loadClimberProfile("nadie", "anonymous")).resolves.toBeUndefined();
  });

  it("loadClimberProfile_otherFailure_propagates", async () => {
    serverFetch.mockRejectedValue(new ApiError({ status: 503 }));

    await expect(loadClimberProfile("ana", "viewer")).rejects.toBeInstanceOf(ApiError);
  });

  it("loadClimberProfile_viewer_asksWithTheToken", async () => {
    serverFetch.mockResolvedValue(profile);

    await expect(loadClimberProfile("ana", "viewer")).resolves.toBe(profile);
    expect(serverFetch).toHaveBeenCalledWith("profiles/by-slug/ana", { authenticated: true });
  });

  it("loadRelationshipSummary_failure_isUndefinedSoTheProfileStillRenders", async () => {
    serverFetch.mockRejectedValue(new Error("down"));

    await expect(loadRelationshipSummary("u1", "anonymous")).resolves.toBeUndefined();
  });
});

describe("climberMetadata", () => {
  it("climberMetadata_unknownProfile_isNotIndexed", async () => {
    await expect(climberMetadata("en", "nadie", undefined, "anonymous")).resolves.toEqual({
      robots: { index: false, follow: false },
    });
  });

  it("climberMetadata_viewerVariant_keepsTheCanonicalButIsNotIndexed", async () => {
    const metadata = await climberMetadata("en", "ana", profile, "viewer");

    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(metadata.alternates?.canonical).toMatch(/\/en\/climbers\/ana$/);
  });

  it("climberMetadata_anonymousVariant_isIndexable", async () => {
    const metadata = await climberMetadata("en", "ana", profile, "anonymous");

    expect(metadata.robots).toBeUndefined();
    expect(metadata.title).toBe("Ana");
  });
});

describe("followList", () => {
  it("parsePage_acceptsOnlyPagesFromTheSecond", () => {
    expect(parsePage("3")).toBe(3);
    expect(parsePage(["2"])).toBe(2);
    expect(parsePage("0")).toBe(1);
    expect(parsePage(undefined)).toBe(1);
  });

  it("loadFollowList_following_usesTheFollowingEndpoint", async () => {
    serverFetch.mockResolvedValue({ items: [] });

    await loadFollowList("following", "u1", 2);

    expect(serverFetch).toHaveBeenCalledWith("social/users/u1/following?page=2&size=20", {
      authenticated: true,
    });
  });

  it("loadFollowList_otherFailure_propagates", async () => {
    serverFetch.mockRejectedValue(new ApiError({ status: 503 }));

    await expect(loadFollowList("followers", "u1", 1)).rejects.toBeInstanceOf(ApiError);
  });

  it("loadCards_noIds_neverCallsTheGateway", async () => {
    await expect(loadCards([])).resolves.toEqual(new Map());
    expect(serverFetch).not.toHaveBeenCalled();
  });
});
