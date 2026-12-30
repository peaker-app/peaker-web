import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Locale } from "@/i18n/config";
import { ApiError } from "@/lib/api/client";
import { IntlWrapper } from "@/test/IntlWrapper";
import type { ClubRankingEntryResponse, ClubRankingResponse, MyClubRankingResponse, ProfileCardResponse } from "@/types/api";

const apiFetch = vi.fn();
const toastSuccess = vi.fn();
const toastError = vi.fn();

vi.mock("sonner", () => ({ toast: { success: (message: string) => toastSuccess(message), error: (message: string) => toastError(message) } }));

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: unknown; children: ReactNode }) => (
    <a href={typeof href === "string" ? href : JSON.stringify(href)} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/api/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/client")>("@/lib/api/client");

  return { ...actual, apiFetch: (path: string, init?: RequestInit) => apiFetch(path, init) };
});

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}));

const { ClubRanking } = await import("./ClubRanking");

const card = (userId: string, displayName: string): ProfileCardResponse => ({
  userId,
  displayName,
  slug: userId,
  avatarUrl: null,
  visibility: "Private",
});

const ranking = (
  entries: ClubRankingEntryResponse[],
  me: MyClubRankingResponse | null = null,
  overrides: Partial<ClubRankingResponse> = {},
): ClubRankingResponse => ({
  metric: "DistinctPeaks",
  period: "Year",
  page: { items: entries, page: 1, size: 20, totalCount: entries.length, totalPages: entries.length === 0 ? 0 : 1 },
  me,
  ...overrides,
});

const serve = (respond: (path: string, init?: RequestInit) => unknown) =>
  apiFetch.mockImplementation((path: string, init?: RequestInit) => {
    if (path.startsWith("profiles/cards")) {
      return Promise.resolve([card("u1", "Ana Peña"), card("u2", "Bea Ruiz")]);
    }

    const result = respond(path, init);

    return result instanceof Error ? Promise.reject(result) : Promise.resolve(result);
  });

const renderRanking = ({ viewerId, locale }: { viewerId?: string; locale?: Locale } = {}) =>
  render(
    <IntlWrapper locale={locale}>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ClubRanking clubId="c1" viewerId={viewerId} />
      </QueryClientProvider>
    </IntlWrapper>,
  );

const rankingCalls = () =>
  apiFetch.mock.calls.map(([path]) => path as string).filter((path) => path.startsWith("social/clubs/c1/ranking"));

afterEach(() => {
  vi.clearAllMocks();
});

describe("ClubRanking", () => {
  it("lists the members with shared positions, private profiles by name and blockers as a Peaker account", async () => {
    serve(() =>
      ranking([
        { position: 1, userId: "u1", value: 4 },
        { position: 1, userId: null, value: 4 },
        { position: 3, userId: "u2", value: 2 },
      ]),
    );

    renderRanking();

    const table = await screen.findByRole("table", { name: "Club members ranked by Distinct peaks" });
    const rows = within(table).getAllByRole("row").slice(1);
    await within(rows[0] as HTMLElement).findByRole("link", { name: "Ana Peña" });
    const cells = rows.map((row) => within(row).getAllByRole("cell").map((cell) => cell.textContent));
    expect(cells.map(([position, , value]) => [position, value])).toEqual([["1", "4"], ["1", "4"], ["3", "2"]]);
    expect(cells.map(([, climber]) => climber)).toEqual([expect.stringContaining("Ana Peña"), "Peaker account", expect.stringContaining("Bea Ruiz")]);
    expect(rankingCalls()[0]).toBe("social/clubs/c1/ranking?metric=DistinctPeaks&period=Year&page=1&size=20");
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });

  it("asks again with the chosen metric and period from the first page", async () => {
    serve(() => ranking([{ position: 1, userId: "u1", value: 3404 }]));
    renderRanking();
    await screen.findByRole("table");

    await userEvent.click(screen.getByRole("radio", { name: "Accumulated metres" }));
    await userEvent.click(screen.getByRole("radio", { name: "All time" }));

    await waitFor(() =>
      expect(rankingCalls()).toContain("social/clubs/c1/ranking?metric=AltitudeMeters&period=AllTime&page=1&size=20"),
    );
  });

  it("explains the accumulated metres only for that metric", async () => {
    serve(() => ranking([{ position: 1, userId: "u1", value: 3404 }]));
    renderRanking();
    await screen.findByRole("table");
    expect(screen.queryByText(/summit altitude/)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("radio", { name: "Accumulated metres" }));

    expect(await screen.findByText(/summit altitude/)).toBeInTheDocument();
  });

  it("formats metres with Latin digits in Arabic", async () => {
    serve(() => ranking([{ position: 1, userId: "u1", value: 12345 }], null, { metric: "AltitudeMeters" }));

    renderRanking({ locale: "ar" });

    const table = await screen.findByRole("table");
    expect(table.textContent).toContain("12,345");
    expect(table.textContent).not.toMatch(/[٠-٩]/);
  });

  it("highlights your row and tells you your position", async () => {
    serve(() => ranking([{ position: 1, userId: "u1", value: 5 }], { position: 1, value: 5, visible: true }));

    renderRanking({ viewerId: "u1" });

    expect(await screen.findByText("You are in position 1 with 5.")).toBeInTheDocument();
    expect(within(screen.getByRole("table")).getAllByRole("row")[1]).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("switch", { name: "Appear in the ranking" })).toBeChecked();
  });

  it("tells a member who has not scored yet", async () => {
    serve(() => ranking([], { position: null, value: 0, visible: true }));

    renderRanking({ viewerId: "u9" });

    expect(await screen.findByText("You have not scored in this period yet.")).toBeInTheDocument();
    expect(screen.getByText("Nobody has scored in this period yet")).toBeInTheDocument();
  });

  it("turns the switch off and shows that you no longer appear", async () => {
    let visible = true;
    serve((path, init) => {
      if (init?.method === "PUT") {
        visible = JSON.parse(String(init.body)).visible;

        return undefined;
      }

      return visible
        ? ranking([{ position: 1, userId: "u1", value: 5 }], { position: 1, value: 5, visible: true })
        : ranking([], { position: null, value: 5, visible: false });
    });
    renderRanking({ viewerId: "u1" });

    await userEvent.click(await screen.findByRole("switch", { name: "Appear in the ranking" }));

    expect(await screen.findByText("You do not appear in this ranking. Your figure: 5.")).toBeInTheDocument();
    expect(apiFetch).toHaveBeenCalledWith("social/clubs/c1/members/me/ranking", expect.objectContaining({ method: "PUT", body: JSON.stringify({ visible: false }) }));
    expect(toastSuccess).toHaveBeenCalledWith("You no longer appear in the ranking");
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("shows the problem when the switch fails", async () => {
    serve((_path, init) =>
      init?.method === "PUT"
        ? new ApiError({ status: 404, title: "Club.MemberNotFound" })
        : ranking([], { position: null, value: 0, visible: true }),
    );
    renderRanking({ viewerId: "u1" });

    await userEvent.click(await screen.findByRole("switch"));

    await waitFor(() => expect(toastError).toHaveBeenCalled());
  });

  it("offers to retry when the ranking cannot be loaded", async () => {
    serve(() => new ApiError({ status: 404, title: "Club.NotFound" }));

    renderRanking();

    expect(await screen.findByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
