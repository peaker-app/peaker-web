import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Locale } from "@/i18n/config";
import { IntlWrapper } from "@/test/IntlWrapper";
import { RadioGroup, RadioGroupItem } from "./RadioGroup";

const renderIn = (locale: Locale) =>
  render(
    <IntlWrapper locale={locale}>
      <RadioGroup defaultValue="a">
        <RadioGroupItem value="a" aria-label="A" />
      </RadioGroup>
    </IntlWrapper>,
  );

describe("RadioGroup", () => {
  it.each([
    ["ar", "rtl"],
    ["es", "ltr"],
  ] as const)("radioGroup_%s_followsTheDirectionOfTheLanguage", (locale, direction) => {
    renderIn(locale);

    expect(screen.getByRole("radiogroup")).toHaveAttribute("dir", direction);
  });
});
