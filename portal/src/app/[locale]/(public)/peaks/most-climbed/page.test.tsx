import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { IntlWrapper } from "@/test/IntlWrapper";
import type { MostClimbedPeakResponse, PagedResponse } from "@/types/api";

const serverFetch = vi.fn();

vi.mock("@/lib/api/server", () => ({
  serverFetch: (path: string) => serverFetch(path),
}));

vi.mock("next-intl/server", async () => {
  const { serverIntlDouble } = await import("@/test/serverIntl");

  return serverIntlDouble;
});

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  Link: ({ href, children, ...props }: { href: string; children: ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}));

const { default: MostClimbedPage } = await import("./page");

const ranking = (
  items: MostClimbedPeakResponse[],
): PagedResponse<MostClimbedPeakResponse> => ({
  items,
  page: 1,
  size: 24,
  totalCount: items.length,
  totalPages: 1,
});

const teide: MostClimbedPeakResponse = {
  peakId: "peak-1",
  peakName: "Teide",
  peakAltitudeMeters: 3715,
  ascentCount: 12,
};

const renderPage = async () =>
  render(
    await MostClimbedPage({
      params: Promise.resolve({ locale: "en" }),
      searchParams: Promise.resolve({}),
    }),
    { wrapper: IntlWrapper },
  );

afterEach(() => {
  vi.clearAllMocks();
});

describe("MostClimbedPage", () => {
  it("mostClimbed_withRankedPeaks_listsThemWithTheirAscentCount", async () => {
    serverFetch.mockImplementation(async (path: string) =>
      path.startsWith("peaks?")
        ? { items: [{ id: "peak-1", name: "Teide", altitudeMeters: 3715, countryCode: "ES", region: null }] }
        : ranking([teide]),
    );

    await renderPage();

    expect(screen.getByRole("heading", { level: 1, name: "Most climbed peaks" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Teide/ })).toHaveAttribute("href", "/peaks/peak-1");
    expect(screen.getByText("12 ascents")).toBeInTheDocument();
  });

  it("mostClimbed_noPublicAscentsYet_saysSoInsteadOfAnEmptyList", async () => {
    serverFetch.mockResolvedValue(ranking([]));

    await renderPage();

    expect(screen.getByText("There are no public ascents yet.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("mostClimbed_rankingUnavailable_showsAnErrorNotAnEmptyList", async () => {
    serverFetch.mockRejectedValue(new ApiError({ status: 503 }));

    await renderPage();

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.queryByText("There are no public ascents yet.")).toBeNull();
  });
});
