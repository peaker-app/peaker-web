import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { IntlWrapper } from "@/test/IntlWrapper";
import { Slider } from "./Slider";

describe("Slider", () => {
  it.each([
    ["ar", "{ArrowLeft}"],
    ["es", "{ArrowRight}"],
  ] as const)("slider_%s_%sIncreasesTheValue", async (locale, key) => {
    render(
      <IntlWrapper locale={locale}>
        <Slider defaultValue={[5]} max={10} thumbLabel="Radius" />
      </IntlWrapper>,
    );

    screen.getByLabelText("Radius").focus();
    await userEvent.keyboard(key);

    expect(screen.getByLabelText("Radius")).toHaveAttribute("aria-valuenow", "6");
  });
});
