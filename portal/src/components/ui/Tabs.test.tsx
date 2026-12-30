import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { Locale } from "@/i18n/config";
import { IntlWrapper } from "@/test/IntlWrapper";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./Tabs";

const renderIn = (locale: Locale) =>
  render(
    <IntlWrapper locale={locale}>
      <Tabs defaultValue="first">
        <TabsList>
          <TabsTrigger value="first">First</TabsTrigger>
          <TabsTrigger value="second">Second</TabsTrigger>
          <TabsTrigger value="third">Third</TabsTrigger>
        </TabsList>
        <TabsContent value="first">Panel</TabsContent>
      </Tabs>
    </IntlWrapper>,
  );

describe("Tabs", () => {
  it.each([
    ["ar", "rtl"],
    ["es", "ltr"],
  ] as const)("tabs_%s_followTheDirectionOfTheLanguage", (locale, direction) => {
    renderIn(locale);

    expect(screen.getByRole("tablist").closest("[dir]")).toHaveAttribute("dir", direction);
  });

  it.each([
    ["ar", "{ArrowLeft}"],
    ["es", "{ArrowRight}"],
  ] as const)("tabs_%s_%sMovesToTheNextTab", async (locale, key) => {
    renderIn(locale);

    await userEvent.click(screen.getByRole("tab", { name: "First" }));
    await userEvent.keyboard(key);

    expect(screen.getByRole("tab", { name: "Second" })).toHaveFocus();
  });
});
