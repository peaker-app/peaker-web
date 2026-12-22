import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IntlWrapper } from "@/test/IntlWrapper";
import type { PeakQuery } from "@/app/[locale]/(public)/peaks/searchParams";

const push = vi.fn();

vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push }) }));

const { PeakSortSelect } = await import("./PeakSortSelect");

const query: PeakQuery = {
  q: "pico",
  page: 4,
  country: "ES",
  region: "",
  minAltitude: "2000",
  maxAltitude: "",
  sort: "",
};

const chooseSort = async (name: string) => {
  const user = userEvent.setup();
  await user.click(screen.getByRole("combobox", { name: "Sort by" }));
  await user.click(await screen.findByRole("option", { name }));
};

afterEach(() => {
  vi.clearAllMocks();
});

describe("PeakSortSelect", () => {
  it("peakSortSelect_withoutSort_showsTheRecommendedOrderFirst", async () => {
    render(<PeakSortSelect query={query} />, { wrapper: IntlWrapper });

    expect(screen.getByRole("combobox", { name: "Sort by" })).toHaveTextContent("Recommended");

    await userEvent.setup().click(screen.getByRole("combobox", { name: "Sort by" }));
    const options = await screen.findAllByRole("option");

    expect(options.map((option) => option.textContent)).toEqual([
      "Recommended",
      "Highest first",
      "Lowest first",
      "Name Z-A",
      "Most prominent",
    ]);
  });

  it("peakSortSelect_choosingAnOrder_keepsSearchAndFiltersAndGoesBackToPageOne", async () => {
    render(<PeakSortSelect query={query} />, { wrapper: IntlWrapper });

    await chooseSort("Highest first");

    expect(push).toHaveBeenCalledWith("/peaks?q=pico&country=ES&minAltitude=2000&sort=altitude-desc");
  });

  it("peakSortSelect_backToRecommended_dropsTheSortFromTheUrl", async () => {
    render(<PeakSortSelect query={{ ...query, sort: "altitude-desc" }} />, { wrapper: IntlWrapper });

    await chooseSort("Recommended");

    expect(push).toHaveBeenCalledWith("/peaks?q=pico&country=ES&minAltitude=2000");
  });
});
