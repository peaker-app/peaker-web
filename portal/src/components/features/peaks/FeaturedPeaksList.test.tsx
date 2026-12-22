import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IntlWrapper } from "@/test/IntlWrapper";
import type {
  NearbyPeakResponse,
  PagedResponse,
  PeakListItemResponse,
} from "@/types/api";

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

const { FeaturedPeaksList } = await import("./FeaturedPeaksList");

const Wrapper = ({ children }: { children: ReactNode }) => (
  <IntlWrapper>
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {children}
    </QueryClientProvider>
  </IntlWrapper>
);

const mulhacen: PeakListItemResponse = {
  id: "peak-1",
  name: "Mulhacén",
  altitudeMeters: 3479,
  altitudeSource: "Wikidata",
  prominenceMeters: null,
  latitude: 37.05,
  longitude: -3.31,
  countryCode: "ES",
  region: null,
  imageUrl: null,
  imageAuthor: null,
  imageLicense: null,
};

const aneto: NearbyPeakResponse = {
  id: "peak-2",
  name: "Aneto",
  altitudeMeters: 3404,
  altitudeSource: "Wikidata",
  latitude: 42.63,
  longitude: 0.65,
  countryCode: "ES",
  region: null,
  imageUrl: null,
  imageAuthor: null,
  imageLicense: null,
  distanceMeters: 4200,
};

const paged = <T,>(items: T[]): PagedResponse<T> => ({
  items,
  page: 1,
  size: 6,
  totalCount: items.length,
  totalPages: 1,
});

const stubNavigator = (key: "geolocation" | "permissions", value: unknown) => {
  Object.defineProperty(navigator, key, {
    value,
    configurable: true,
    writable: true,
  });
};

const grantPosition = () =>
  stubNavigator("geolocation", {
    getCurrentPosition: (success: PositionCallback) =>
      success({ coords: { latitude: 42.6, longitude: 0.6 } } as GeolocationPosition),
  });

const respondWith = (body: unknown, status = 200) => {
  const fetchMock = vi
    .fn()
    .mockResolvedValue({ ok: status < 400, status, json: async () => body });
  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
};

const renderList = () =>
  render(<FeaturedPeaksList peaks={[mulhacen]} />, { wrapper: Wrapper });

afterEach(() => {
  vi.unstubAllGlobals();
  stubNavigator("geolocation", undefined);
  stubNavigator("permissions", undefined);
});

describe("FeaturedPeaksList", () => {
  it("featuredPeaksList_permissionNotYetGiven_neverAsksOnLoad", () => {
    const getCurrentPosition = vi.fn();
    stubNavigator("geolocation", { getCurrentPosition });

    renderList();

    expect(getCurrentPosition).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: /Mulhacén/ })).toBeInTheDocument();
  });

  it("featuredPeaksList_permissionAlreadyGranted_showsTheHighestNearbyWithoutAsking", async () => {
    stubNavigator("permissions", { query: async () => ({ state: "granted" }) });
    grantPosition();
    const fetchMock = respondWith(paged([aneto]));

    renderList();

    expect(await screen.findByText("Featured peaks in your area")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Aneto/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Mulhacén/ })).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/radius=100000.*sort=altitude-desc/),
      expect.anything(),
    );
  });

  it("featuredPeaksList_buttonPressed_asksForThePositionAndShowsTheNearbyPeaks", async () => {
    grantPosition();
    respondWith(paged([aneto]));
    renderList();

    await userEvent.click(screen.getByRole("button", { name: "Show peaks in my area" }));

    expect(await screen.findByRole("link", { name: /Aneto/ })).toBeInTheDocument();
  });

  it("featuredPeaksList_positionRefused_keepsTheSelectionAndSaysWhy", async () => {
    stubNavigator("geolocation", {
      getCurrentPosition: (_: PositionCallback, failure: PositionErrorCallback) =>
        failure({} as GeolocationPositionError),
    });
    renderList();

    await userEvent.click(screen.getByRole("button", { name: "Show peaks in my area" }));

    expect(
      screen.getByText("We couldn't get your location, so we're keeping this selection."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Mulhacén/ })).toBeInTheDocument();
  });

  it("featuredPeaksList_noPeaksNearby_keepsTheSelectionAndSaysWhy", async () => {
    grantPosition();
    respondWith(paged([]));
    renderList();

    await userEvent.click(screen.getByRole("button", { name: "Show peaks in my area" }));

    expect(
      await screen.findByText("There are no peaks near you, so we're keeping this selection."),
    ).toBeInTheDocument();
    expect(screen.getByText("Featured peaks")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Mulhacén/ })).toBeInTheDocument();
  });

  it("featuredPeaksList_nearbyFailed_keepsTheSelectionAndSaysWhy", async () => {
    grantPosition();
    respondWith({ status: 400, title: "Bad request" }, 400);
    renderList();

    await userEvent.click(screen.getByRole("button", { name: "Show peaks in my area" }));

    expect(
      await screen.findByText("We couldn't load the peaks in your area. Please try again later."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Mulhacén/ })).toBeInTheDocument();
  });
});
