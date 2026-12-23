import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import type { ClubDetailResponse } from "@/types/api";

const serverFetch = vi.fn();

vi.mock("@/lib/api/server", () => ({
  serverFetch: (path: string, options?: unknown) => serverFetch(path, options),
}));

vi.mock("next-intl/server", async () => {
  const { serverIntlDouble } = await import("@/test/serverIntl");

  return {
    ...serverIntlDouble,
    getTranslations: (scope?: string | { namespace?: string }) =>
      serverIntlDouble.getTranslations(typeof scope === "string" ? scope : scope?.namespace),
  };
});

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

const { clubJsonLd, clubMetadata, isIndexable, loadClub, serializeJsonLd } = await import("./clubPage");
const { loadManagedClub } = await import("./managedClub");

const club: ClubDetailResponse = {
  id: "c1",
  slug: "cumbres",
  name: "Cumbres",
  avatarUrl: null,
  visibility: "Public",
  joinPolicy: "Open",
  memberCount: 3,
  isHidden: false,
  description: null,
  myRole: null,
  myStatus: null,
  isCardOnly: false,
  totalAscents: 0,
  distinctPeaks: 0,
};

afterEach(() => {
  vi.clearAllMocks();
  serverFetch.mockReset();
});

describe("loadClub", () => {
  it("loadClub_anonymous_revalidatesWithoutToken", async () => {
    serverFetch.mockResolvedValue(club);

    await expect(loadClub("cumbres", "anonymous")).resolves.toBe(club);
    expect(serverFetch).toHaveBeenCalledWith("social/clubs/cumbres", { revalidate: expect.any(Number) });
  });

  it("loadClub_viewer_sendsTheToken", async () => {
    serverFetch.mockResolvedValue(club);

    await loadClub("cumbres", "viewer");

    expect(serverFetch).toHaveBeenCalledWith("social/clubs/cumbres", { authenticated: true });
  });

  it("loadClub_notFound_isUndefined", async () => {
    serverFetch.mockRejectedValue(new ApiError({ status: 404, title: "Club.NotFound" }));

    await expect(loadClub("nope", "anonymous")).resolves.toBeUndefined();
  });

  it("loadClub_otherFailure_propagates", async () => {
    serverFetch.mockRejectedValue(new ApiError({ status: 503, title: "down" }));

    await expect(loadClub("cumbres", "anonymous")).rejects.toBeInstanceOf(ApiError);
  });
});

describe("isIndexable", () => {
  it.each([
    [club, "anonymous", true],
    [club, "viewer", false],
    [{ ...club, visibility: "Private" as const }, "anonymous", false],
    [{ ...club, isHidden: true }, "anonymous", false],
    [undefined, "anonymous", false],
  ] as const)("isIndexable_case%#", (value, audience, expected) => {
    expect(isIndexable(value, audience)).toBe(expected);
  });
});

describe("clubMetadata", () => {
  it("clubMetadata_missingClub_isNotIndexed", async () => {
    await expect(clubMetadata("en", "nope", undefined, "anonymous")).resolves.toEqual({ robots: { index: false, follow: false } });
  });

  it("clubMetadata_publicClub_isIndexedWithAFallbackDescription", async () => {
    const metadata = await clubMetadata("en", "cumbres", club, "anonymous");

    expect(metadata.title).toBe("Cumbres");
    expect(metadata.description).toBe("Cumbres, a mountain club on Peaker.");
    expect(metadata.robots).toBeUndefined();
  });

  it("clubMetadata_privateClub_usesItsDescriptionButIsNotIndexed", async () => {
    const metadata = await clubMetadata("en", "cumbres", { ...club, visibility: "Private", description: "Salidas." }, "anonymous");

    expect(metadata.description).toBe("Salidas.");
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});

describe("jsonLd", () => {
  it("serializeJsonLd_escapesScriptBreakouts", () => {
    expect(serializeJsonLd({ name: "</script><b>" })).toBe('{"name":"\\u003c/script>\\u003cb>"}');
  });

  it("clubJsonLd_describesTheClub", () => {
    expect(clubJsonLd("es", { ...club, description: "Salidas." })).toMatchObject({
      "@type": "SportsOrganization",
      name: "Cumbres",
      url: expect.stringMatching(/\/es\/clubs\/cumbres$/),
      description: "Salidas.",
    });
    expect(clubJsonLd("es", club)).not.toHaveProperty("description");
  });
});

describe("loadManagedClub", () => {
  it.each(["Owner", "Admin"] as const)("loadManagedClub_%s_getsTheClub", async (myRole) => {
    serverFetch.mockResolvedValue({ ...club, myRole });

    await expect(loadManagedClub("cumbres")).resolves.toMatchObject({ myRole });
  });

  it("loadManagedClub_plainMember_isNotFound", async () => {
    serverFetch.mockResolvedValue({ ...club, myRole: "Member" });

    await expect(loadManagedClub("cumbres")).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("loadManagedClub_missingClub_isNotFound", async () => {
    serverFetch.mockRejectedValue(new ApiError({ status: 404, title: "Club.NotFound" }));

    await expect(loadManagedClub("cumbres")).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
