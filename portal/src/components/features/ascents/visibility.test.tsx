import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { IntlWrapper } from "@/test/IntlWrapper";
import { VisibilityBadge } from "./VisibilityBadge";
import { VisibilityRadioGroup } from "./VisibilityRadioGroup";

describe("VisibilityRadioGroup", () => {
  it("visibilityRadioGroup_offersFollowersOnlyBetweenPublicAndPrivate", () => {
    render(<VisibilityRadioGroup value="Public" onChange={vi.fn()} />, { wrapper: IntlWrapper });

    expect(screen.getAllByRole("radio").map((radio) => radio.getAttribute("value"))).toEqual([
      "Public",
      "FollowersOnly",
      "Private",
    ]);
    expect(screen.getByText("Only your accepted followers, even if your profile is public.")).toBeInTheDocument();
  });

  it("visibilityRadioGroup_choosingFollowersOnly_reportsIt", async () => {
    const onChange = vi.fn();
    render(<VisibilityRadioGroup value="Public" onChange={onChange} />, { wrapper: IntlWrapper });

    await userEvent.click(screen.getByRole("radio", { name: /Followers only/ }));

    expect(onChange).toHaveBeenCalledWith("FollowersOnly");
  });

  it("visibilityRadioGroup_publicHint_warnsThatAPrivateProfileNarrowsIt", () => {
    render(<VisibilityRadioGroup value="Private" onChange={vi.fn()} />, { wrapper: IntlWrapper });

    expect(screen.getByText(/If your profile is private, only your followers/)).toBeInTheDocument();
  });
});

describe("VisibilityBadge", () => {
  it.each([
    ["Public", "Public"],
    ["FollowersOnly", "Followers only"],
    ["Private", "Private"],
  ] as const)("visibilityBadge_%s_isLabelled", (value, label) => {
    render(<VisibilityBadge value={value} />, { wrapper: IntlWrapper });

    expect(screen.getByText(label)).toBeInTheDocument();
  });
});
