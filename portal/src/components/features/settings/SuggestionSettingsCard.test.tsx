import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { IntlWrapper } from "@/test/IntlWrapper";

const apiFetch = vi.fn();
const toastSuccess = vi.fn();

vi.mock("@/lib/api/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/client")>("@/lib/api/client");

  return { ...actual, apiFetch: (path: string, init?: RequestInit) => apiFetch(path, init) };
});

vi.mock("sonner", () => ({ toast: { success: (message: string) => toastSuccess(message), error: vi.fn() } }));

const { SuggestionSettingsCard } = await import("./SuggestionSettingsCard");

const serve = (suggestMe: boolean, save: () => Promise<unknown> = () => Promise.resolve(undefined)) =>
  apiFetch.mockImplementation((_path: string, init?: RequestInit) =>
    init?.method === "PUT" ? save() : Promise.resolve({ suggestMe }),
  );

const Wrapper = ({ children }: { children: ReactNode }) => (
  <IntlWrapper>
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>
  </IntlWrapper>
);

afterEach(() => {
  vi.clearAllMocks();
  apiFetch.mockReset();
});

describe("SuggestionSettingsCard", () => {
  it("suggestionSettings_loaded_showsTheSwitchWithItsHelp", async () => {
    serve(false);
    render(<SuggestionSettingsCard />, { wrapper: Wrapper });

    const toggle = await screen.findByRole("switch", { name: "Suggest me to other climbers" });

    await waitFor(() => expect(toggle).toBeEnabled());
    expect(toggle).not.toBeChecked();
    expect(toggle).toHaveAccessibleDescription(expect.stringContaining("only uses your public ascents"));
    expect(apiFetch).toHaveBeenCalledWith("social/me/suggestion-settings", undefined);
  });

  it("suggestionSettings_turnedOff_savesItAndConfirms", async () => {
    serve(true);
    render(<SuggestionSettingsCard />, { wrapper: Wrapper });
    const toggle = await screen.findByRole("switch", { name: "Suggest me to other climbers" });
    await waitFor(() => expect(toggle).toBeChecked());

    await userEvent.click(toggle);

    await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith("You'll no longer appear in other climbers' suggestions."));
    expect(apiFetch).toHaveBeenCalledWith("social/me/suggestion-settings", {
      method: "PUT",
      body: JSON.stringify({ suggestMe: false }),
    });
    expect(toggle).not.toBeChecked();
  });

  it("suggestionSettings_saveFails_restoresTheSwitchAndSaysWhy", async () => {
    serve(true, () => Promise.reject(new ApiError({ status: 500, title: "Server" })));
    render(<SuggestionSettingsCard />, { wrapper: Wrapper });
    const toggle = await screen.findByRole("switch", { name: "Suggest me to other climbers" });
    await waitFor(() => expect(toggle).toBeChecked());

    await userEvent.click(toggle);

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(toggle).toBeChecked();
    expect(toastSuccess).not.toHaveBeenCalled();
  });
});
