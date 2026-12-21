import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { IntlWrapper } from "@/test/IntlWrapper";
import { Pagination, pageWindow } from "./Pagination";

const noop = () => undefined;

const range = (from: number, to: number): number[] =>
  Array.from({ length: to - from + 1 }, (_unused, index) => from + index);

const pageNumbers = (): number[] =>
  screen
    .getAllByRole("button", { name: /^Page \d+$/ })
    .map((button) => Number(button.textContent));

describe("pageWindow", () => {
  it("pageWindow_inTheMiddle_isCentredOnTheCurrentPage", () => {
    expect(pageWindow(25, 40, 5)).toEqual(range(20, 30));
  });

  it("pageWindow_nearTheStart_shiftsRightToKeepItsWidth", () => {
    expect(pageWindow(2, 40, 5)).toEqual(range(1, 11));
  });

  it("pageWindow_nearTheEnd_shiftsLeftToKeepItsWidth", () => {
    expect(pageWindow(39, 40, 5)).toEqual(range(30, 40));
  });

  it("pageWindow_fewerPagesThanTheWindow_listsThemAll", () => {
    expect(pageWindow(2, 3, 5)).toEqual([1, 2, 3]);
  });
});

describe("Pagination", () => {
  it("pagination_singlePage_rendersNothing", () => {
    const { container } = render(
      <Pagination page={1} totalPages={1} onPageChange={noop} />,
      { wrapper: IntlWrapper },
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("pagination_inTheMiddle_showsTheElevenNearestPagesWithTheCurrentOneMarked", () => {
    render(<Pagination page={25} totalPages={40} onPageChange={noop} />, {
      wrapper: IntlWrapper,
    });

    expect(pageNumbers()).toEqual(range(20, 30));
    expect(screen.getByRole("button", { name: "Page 25" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("Page 25 of 40")).toBeInTheDocument();
  });

  it("pagination_onNarrowScreens_keepsOnlyTheFiveNearestPages", () => {
    render(<Pagination page={25} totalPages={40} onPageChange={noop} />, {
      wrapper: IntlWrapper,
    });

    const wideOnly = pageNumbers().filter((value) =>
      screen.getByRole("button", { name: `Page ${value}` }).classList.contains("hidden"),
    );

    expect(wideOnly).toEqual([20, 21, 22, 28, 29, 30]);
  });

  it("pagination_currentPageClicked_reportsNothing", async () => {
    const onPageChange = vi.fn();
    render(<Pagination page={25} totalPages={40} onPageChange={onPageChange} />, {
      wrapper: IntlWrapper,
    });

    await userEvent.click(screen.getByRole("button", { name: "Page 25" }));

    expect(onPageChange).not.toHaveBeenCalled();
  });

  it("pagination_firstPage_disablesTheWayBack", () => {
    render(<Pagination page={1} totalPages={5} onPageChange={noop} />, {
      wrapper: IntlWrapper,
    });

    expect(screen.getByRole("button", { name: "First page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next page" })).toBeEnabled();
  });

  it("pagination_lastPage_disablesTheWayForward", () => {
    render(<Pagination page={5} totalPages={5} onPageChange={noop} />, {
      wrapper: IntlWrapper,
    });

    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Last page" })).toBeDisabled();
  });

  it.each([
    ["Next page", 26],
    ["Previous page", 24],
    ["First page", 1],
    ["Last page", 40],
    ["Page 28", 28],
  ])("pagination_%sClicked_reportsThatPage", async (name, expected) => {
    const onPageChange = vi.fn();
    render(<Pagination page={25} totalPages={40} onPageChange={onPageChange} />, {
      wrapper: IntlWrapper,
    });

    await userEvent.click(screen.getByRole("button", { name }));

    expect(onPageChange).toHaveBeenCalledWith(expected);
  });
});
