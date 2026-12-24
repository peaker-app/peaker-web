import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { IntlWrapper } from "@/test/IntlWrapper";
import type { ProfileCardResponse, SuggestionResponse } from "@/types/api";

const apiFetch = vi.fn();
const session = vi.fn();
const refresh = vi.fn();

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }),
  Link: ({ href, children, ...rest }: { href: unknown; children: ReactNode }) => (
    <a href={typeof href === "string" ? href : JSON.stringify(href)} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/layout/HeaderAuthActions", () => ({
  useSessionState: () => session(),
}));

vi.mock("@/lib/api/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/client")>("@/lib/api/client");

  return { ...actual, apiFetch: (path: string, init?: RequestInit) => apiFetch(path, init) };
});

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}));

const { FollowSuggestions } = await import("./FollowSuggestions");

const suggestion = (userId: string, peaksInCommon: number | null, sameZone: boolean | null): SuggestionResponse => ({
  userId,
  peaksInCommon,
  sameZone,
});

const card = (userId: string, displayName: string, visibility: "Public" | "Private" = "Public"): ProfileCardResponse => ({
  userId,
  displayName,
  slug: userId,
  avatarUrl: null,
  visibility,
});

const cards = [card("u1", "Ana Peña"), card("u2", "Bea Gil"), card("u3", "Carl Roca"), card("u4", "Dan Ruiz", "Private")];

interface Stub {
  suggestions: () => SuggestionResponse[];
  dismiss?: () => Promise<unknown>;
}

const serve = ({ suggestions, dismiss = () => Promise.resolve(undefined) }: Stub) =>
  apiFetch.mockImplementation((path: string, init?: RequestInit) => {
    if (path.startsWith("social/suggestions?")) {
      return Promise.resolve(suggestions());
    }

    if (path.endsWith("/dismiss")) {
      return dismiss();
    }

    if (path === "social/follows" && init?.method === "POST") {
      return Promise.resolve({ userId: JSON.parse(String(init.body)).userId, status: "Following" });
    }

    return Promise.resolve(path.startsWith("profiles/cards") ? cards : undefined);
  });

const signedIn = (authenticated: boolean) => session.mockReturnValue({ data: { authenticated }, isPending: false });

const Wrapper = ({ children }: { children: ReactNode }) => (
  <IntlWrapper>
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>
  </IntlWrapper>
);

const twoSuggestions = () => [suggestion("u1", 3, true), suggestion("u2", 1, false)];

afterEach(() => {
  vi.clearAllMocks();
  apiFetch.mockReset();
});

describe("FollowSuggestions", () => {
  it("followSuggestions_withoutASession_rendersNothingAndAsksForNothing", () => {
    signedIn(false);
    const { container } = render(<FollowSuggestions />, { wrapper: Wrapper });

    expect(container).toBeEmptyDOMElement();
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it("followSuggestions_eachReason_isShownAndAPrivateProfileHasNone", async () => {
    signedIn(true);
    serve({
      suggestions: () => [suggestion("u1", 3, true), suggestion("u2", 1, false), suggestion("u3", 0, true), suggestion("u4", null, null)],
    });
    render(<FollowSuggestions />, { wrapper: Wrapper });

    expect(await screen.findByRole("region", { name: "Who to follow" })).toBeInTheDocument();
    expect(screen.getByText("3 peaks in common · From your area")).toBeInTheDocument();
    expect(screen.getByText("1 peak in common")).toBeInTheDocument();
    expect(screen.getByText("From your area")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    expect(screen.getByRole("button", { name: "Not interested: Dan Ruiz" })).toBeInTheDocument();
    expect(apiFetch).toHaveBeenCalledWith("social/suggestions?size=5", undefined);
  });

  it("followSuggestions_noSuggestions_rendersNothing", async () => {
    signedIn(true);
    serve({ suggestions: () => [] });
    const { container } = render(<FollowSuggestions />, { wrapper: Wrapper });

    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("social/suggestions?size=5", undefined));
    expect(container).toBeEmptyDOMElement();
  });

  it("followSuggestions_dismiss_removesTheCardAndFocusesTheNextOne", async () => {
    signedIn(true);
    serve({ suggestions: twoSuggestions });
    render(<FollowSuggestions />, { wrapper: Wrapper });

    await userEvent.click(await screen.findByRole("button", { name: "Not interested: Ana Peña" }));

    await waitFor(() => expect(screen.queryByText("Ana Peña")).toBeNull());
    expect(apiFetch).toHaveBeenCalledWith("social/suggestions/u1/dismiss", { method: "POST" });
    await waitFor(() => expect(screen.getByRole("link", { name: "Bea Gil" })).toHaveFocus());
  });

  it("followSuggestions_followTheLastOne_removesItAndFocusesTheHeading", async () => {
    signedIn(true);
    let remaining = [suggestion("u1", 3, true)];
    serve({ suggestions: () => remaining });
    render(<FollowSuggestions />, { wrapper: Wrapper });

    remaining = [];
    await userEvent.click(await screen.findByRole("button", { name: "Follow" }));

    expect(await screen.findByText("No more suggestions for now.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Who to follow" })).toHaveFocus();
    expect(apiFetch).toHaveBeenCalledWith("social/follows", expect.objectContaining({ method: "POST" }));
  });

  it("followSuggestions_dismissFails_bringsTheCardBackAndSaysWhy", async () => {
    signedIn(true);
    serve({
      suggestions: twoSuggestions,
      dismiss: () => Promise.reject(new ApiError({ status: 400, title: "Suggestion.OwnProfile" })),
    });
    render(<FollowSuggestions />, { wrapper: Wrapper });

    await userEvent.click(await screen.findByRole("button", { name: "Not interested: Ana Peña" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("You can't dismiss yourself.");
    expect(screen.getByText("Ana Peña")).toBeInTheDocument();
  });
});
