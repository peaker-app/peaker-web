import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { IntlWrapper } from "@/test/IntlWrapper";
import { Select, SelectTrigger, SelectValue } from "./Select";

describe("Select", () => {
  it.each([
    ["ar", "rtl"],
    ["es", "ltr"],
  ] as const)("select_%s_followsTheDirectionOfTheLanguage", (locale, direction) => {
    render(
      <IntlWrapper locale={locale}>
        <Select>
          <SelectTrigger aria-label="Order">
            <SelectValue placeholder="Name" />
          </SelectTrigger>
        </Select>
      </IntlWrapper>,
    );

    expect(screen.getByRole("combobox")).toHaveAttribute("dir", direction);
  });
});
