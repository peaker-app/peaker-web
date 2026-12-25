import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IntlWrapper } from "@/test/IntlWrapper";
import type { ProfileCardResponse } from "@/types/api";

const refresh = vi.fn();
const apiFetch = vi.fn();

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ refresh }),
  Link: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a>,
}));

vi.mock("@/lib/api/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/client")>("@/lib/api/client");

  return { ...actual, apiFetch: (path: string, init?: RequestInit) => apiFetch(path, init) };
});

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const { CompanionsPicker } = await import("./CompanionsPicker");
const { CompanionTags } = await import("./CompanionTags");
const { CompanionsSummary } = await import("./CompanionsSummary");

const card = (userId: string, displayName: string): ProfileCardResponse => ({
  userId,
  displayName,
  slug: userId,
  avatarUrl: null,
  visibility: "Public",
});

const ana = card("ana", "Ana Peña");
const luis = card("luis", "Luis Gil");

const Wrapper = ({ children }: { children: ReactNode }) => (
  <IntlWrapper>
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {children}
    </QueryClientProvider>
  </IntlWrapper>
);

const Picker = ({ initial = [], max = 10, disabled = false }: { initial?: ProfileCardResponse[]; max?: number; disabled?: boolean }) => {
  const [value, setValue] = useState(initial);

  return (
    <CompanionsPicker inputId="companions" value={value} onChange={setValue} max={max} disabled={disabled} excludedIds={["me"]} />
  );
};

const searchReturns = (cards: ProfileCardResponse[]) =>
  apiFetch.mockImplementation(async (path: string) =>
    path.startsWith("profiles/search") ? { items: cards, page: 1, size: 10, totalCount: cards.length, totalPages: 1 } : [],
  );

afterEach(() => {
  vi.clearAllMocks();
});

describe("CompanionsPicker", () => {
  it("companionsPicker_pickingAResult_addsAChipAndHidesItFromTheResults", async () => {
    searchReturns([ana, luis, card("me", "Yo")]);
    render(<Picker />, { wrapper: Wrapper });

    await userEvent.type(screen.getByRole("combobox"), "an");
    await userEvent.click(await screen.findByRole("option", { name: /Ana Peña/ }));

    expect(screen.getByRole("list", { name: "Tagged companions" })).toHaveTextContent("Ana Peña");
    expect(screen.getByText("1 of 10 companions")).toBeInTheDocument();
    expect(apiFetch.mock.calls[0]?.[0]).toBe("profiles/search?q=an&page=1&size=10");

    await userEvent.type(screen.getByRole("combobox"), "an");
    await screen.findByRole("option", { name: /Luis Gil/ });
    expect(screen.queryByRole("option", { name: /Ana Peña/ })).toBeNull();
    expect(screen.queryByRole("option", { name: /Yo/ })).toBeNull();
  });

  it("companionsPicker_removeButton_takesTheChipAway", async () => {
    render(<Picker initial={[ana, luis]} />, { wrapper: Wrapper });

    await userEvent.click(screen.getByRole("button", { name: "Remove Ana Peña" }));

    expect(screen.queryByText("Ana Peña")).toBeNull();
    expect(screen.getByText("1 of 10 companions")).toBeInTheDocument();
  });

  it("companionsPicker_atTheMaximum_disablesTheSearch", () => {
    render(<Picker initial={[ana, luis]} max={2} />, { wrapper: Wrapper });

    expect(screen.getByRole("combobox")).toBeDisabled();
    expect(screen.getByText("You've reached the maximum of 2 companions.")).toBeInTheDocument();
  });

  it("companionsPicker_disabled_blocksSearchAndChips", () => {
    render(<Picker initial={[ana]} disabled />, { wrapper: Wrapper });

    expect(screen.getByRole("combobox")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Remove Ana Peña" })).toBeDisabled();
  });

  it("companionsPicker_shortTerm_asksForMoreCharactersWithoutSearching", async () => {
    render(<Picker />, { wrapper: Wrapper });

    await userEvent.type(screen.getByRole("combobox"), "a");

    expect(await screen.findByText("Type at least 2 characters.")).toBeInTheDocument();
    expect(apiFetch).not.toHaveBeenCalled();
  });
});

describe("CompanionTags", () => {
  it("companionTags_linksEveryVisibleCompanionAndSkipsTheOnesWithoutACard", async () => {
    apiFetch.mockResolvedValue([ana, luis]);
    render(<CompanionTags ascentId="a1" companionIds={["ana", "hidden", "luis"]} />, { wrapper: Wrapper });

    expect(await screen.findByRole("link", { name: "Ana Peña" })).toHaveAttribute("href", "/climbers/ana");
    expect(screen.getByRole("link", { name: "Luis Gil" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.queryByRole("button", { name: "Remove me from this ascent" })).toBeNull();
  });

  it("companionTags_forTheTaggedViewer_removesThemAfterConfirming", async () => {
    apiFetch.mockImplementation(async (path: string) => (path.startsWith("profiles/cards") ? [ana] : undefined));
    render(<CompanionTags ascentId="a1" companionIds={["ana"]} viewerId="ana" />, { wrapper: Wrapper });

    await userEvent.click(await screen.findByRole("button", { name: "Remove me from this ascent" }));
    const buttons = await screen.findAllByRole("button", { name: "Remove me from this ascent" });
    await userEvent.click(buttons[buttons.length - 1]!);

    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("ascents/a1/companions/me", { method: "DELETE" }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it("companionTags_withoutTags_rendersNothing", () => {
    const { container } = render(<CompanionTags ascentId="a1" companionIds={[]} />, { wrapper: Wrapper });

    expect(container).toBeEmptyDOMElement();
  });
});

describe("CompanionsSummary", () => {
  it("companionsSummary_namesTheFirstAndCountsTheRest", () => {
    render(<CompanionsSummary cards={[ana, luis, card("eve", "Eve")]} />, { wrapper: IntlWrapper });

    expect(screen.getByText("with Ana Peña and 2 more")).toBeInTheDocument();
  });

  it("companionsSummary_withOneCompanion_namesThemAlone", () => {
    render(<CompanionsSummary cards={[ana]} />, { wrapper: IntlWrapper });

    expect(screen.getByText("with Ana Peña")).toBeInTheDocument();
  });

  it("companionsSummary_withNobody_rendersNothing", () => {
    const { container } = render(<CompanionsSummary cards={[]} />, { wrapper: IntlWrapper });

    expect(container).toBeEmptyDOMElement();
  });
});
