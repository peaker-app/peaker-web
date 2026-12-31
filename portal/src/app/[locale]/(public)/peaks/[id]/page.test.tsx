import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IntlWrapper } from "@/test/IntlWrapper";

const serverFetch = vi.fn();

vi.mock("@/lib/api/server", () => ({
  serverFetch: (path: string) => serverFetch(path),
}));

vi.mock("next-intl/server", async () => {
  const { serverIntlDouble } = await import("@/test/serverIntl");

  return serverIntlDouble;
});

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("@/components/features/peaks/PeakMap", () => ({ PeakMap: () => null }));
vi.mock("@/components/features/peaks/PeakActions", () => ({
  PeakActions: () => null,
}));
vi.mock("@/components/features/peaks/FollowedClimbers", () => ({
  FollowedClimbers: () => null,
}));

const { default: PeakDetailPage } = await import("./page");

const hostileName = "K2</script><script>alert(1)</script>";

const hostilePeak = {
  id: "peak-1",
  wikidataId: "Q43512",
  name: hostileName,
  altitudeMeters: 8611,
  altitudeSource: "Measured",
  latitude: 35.88,
  longitude: 76.51,
  countryCode: "PK",
  region: null,
  imageUrl: null,
  alternativeNames: [
    { languageCode: "en", name: hostileName, isOfficial: false },
  ],
};

afterEach(() => {
  vi.clearAllMocks();
});

describe("PeakDetailPage", () => {
  it("peakDetail_nameWithAScriptBreakout_staysInsideTheStructuredData", async () => {
    serverFetch.mockResolvedValue(hostilePeak);

    const { container } = render(
      await PeakDetailPage({
        params: Promise.resolve({ locale: "en", id: "peak-1" }),
      }),
      { wrapper: IntlWrapper },
    );

    const structuredData = container.querySelector(
      'script[type="application/ld+json"]',
    );

    expect(structuredData?.innerHTML).not.toContain("<");
    expect(JSON.parse(structuredData?.innerHTML ?? "")).toMatchObject({
      name: hostileName,
      alternateName: [hostileName],
    });
    expect(
      screen.getByRole("heading", { level: 1, name: hostileName }),
    ).toBeInTheDocument();
  });
});
