import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IntlWrapper } from "@/test/IntlWrapper";
import type { AscentFeedSummaryResponse } from "@/types/api";

const apiFetch = vi.fn();

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a>,
}));

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}));

vi.mock("@/lib/api/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/client")>("@/lib/api/client");

  return { ...actual, apiFetch: (path: string, init?: RequestInit) => apiFetch(path, init) };
});

const { TaggedAscentsList } = await import("./TaggedAscentsList");
const { ApiError } = await import("@/lib/api/client");

const Wrapper = ({ children }: { children: ReactNode }) => (
  <IntlWrapper>
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {children}
    </QueryClientProvider>
  </IntlWrapper>
);

const ascent: AscentFeedSummaryResponse = {
  id: "a1",
  userId: "vic",
  peakId: "p1",
  peakName: "Aneto",
  peakAltitudeMeters: 3404,
  ascentDate: "2026-07-01",
  visibility: "Public",
  thumbnailUrl: null,
};

const serve = (items: AscentFeedSummaryResponse[]) =>
  apiFetch.mockImplementation(async (path: string) =>
    path.startsWith("profiles/cards")
      ? [{ userId: "vic", displayName: "Víctor", slug: "vic", avatarUrl: null, visibility: "Public" }]
      : { items, page: 1, size: 20, totalCount: items.length, totalPages: 1 },
  );

afterEach(() => {
  vi.clearAllMocks();
});

describe("TaggedAscentsList", () => {
  it("taggedAscentsList_listsTheAscentsWithWhoLoggedThem", async () => {
    serve([ascent]);
    render(<TaggedAscentsList userId="luis" />, { wrapper: Wrapper });

    expect(await screen.findByRole("link", { name: /Aneto/ })).toHaveAttribute("href", "/ascents/a1");
    expect(await screen.findByText("Logged by Víctor")).toBeInTheDocument();
    expect(apiFetch.mock.calls[0]?.[0]).toBe("ascents/by-user/luis/tagged?page=1&size=20");
  });

  it("taggedAscentsList_withoutAscents_saysSo", async () => {
    serve([]);
    render(<TaggedAscentsList userId="luis" />, { wrapper: Wrapper });

    expect(await screen.findByText("Not tagged in any ascent you can see yet.")).toBeInTheDocument();
  });

  it("taggedAscentsList_closedProfile_saysItIsNotVisible", async () => {
    apiFetch.mockRejectedValue(new ApiError({ status: 404, title: "Ascent.ProfileNotVisible" }));
    render(<TaggedAscentsList userId="luis" />, { wrapper: Wrapper });

    expect(await screen.findByText("This profile's ascents aren't visible.")).toBeInTheDocument();
  });
});
