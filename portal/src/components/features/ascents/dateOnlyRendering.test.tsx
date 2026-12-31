import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import messages from "../../../../messages/en.json";
import { StatsGrid } from "@/components/features/profile/StatsGrid";

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

const { AscentCard } = await import("./AscentCard");

const renderIn = (timeZone: string, children: ReactNode) =>
  render(
    <NextIntlClientProvider locale="en" messages={messages} timeZone={timeZone}>
      {children}
    </NextIntlClientProvider>,
  );

const timeZones = ["Pacific/Kiritimati", "Europe/Madrid", "America/Los_Angeles"];

describe("date-only values", () => {
  it.each(timeZones)("ascentCard_formattedIn%s_keepsTheAscentDay", (timeZone) => {
    renderIn(
      timeZone,
      <AscentCard
        href="/dashboard/ascents/ascent-1"
        ascent={{
          id: "ascent-1",
          peakName: "Aneto",
          peakAltitudeMeters: 3404,
          ascentDate: "2026-06-10",
          visibility: "Public",
          thumbnailUrl: null,
          moderationStatus: "Visible",
        }}
      />,
    );

    expect(screen.getByText(/June 10, 2026/)).toBeInTheDocument();
  });

  it.each(timeZones)("statsGrid_formattedIn%s_keepsTheLastAscentDay", (timeZone) => {
    renderIn(
      timeZone,
      <StatsGrid
        stats={{
          totalAscents: 1,
          distinctPeaks: 1,
          highestAltitudeMeters: 3404,
          highestPeakId: "peak-1",
          highestPeakName: "Aneto",
          lastAscentDate: "2026-06-10",
        }}
      />,
    );

    expect(screen.getByText(/Jun 10, 2026/)).toBeInTheDocument();
  });
});
