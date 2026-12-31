import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "../../../../messages/en.json";
import { ApiError } from "@/lib/api/client";

const apiFetch = vi.fn();
const replace = vi.fn();
const refresh = vi.fn();
const toastError = vi.fn();

vi.mock("sonner", () => ({
  toast: { error: (message: string) => toastError(message) },
}));

vi.mock("@/hooks/useFreshNavigation", () => ({ useFreshNavigation: () => replace }));

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ replace, refresh }),
  usePathname: () => "/dashboard/settings/account",
  Link: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("@/lib/api/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/client")>(
    "@/lib/api/client",
  );

  return { ...actual, apiFetch: (path: string, init?: RequestInit) => apiFetch(path, init) };
});

const { AccountCards } = await import("./AccountCards");
const { DeleteAccountDialog } = await import("./DeleteAccountDialog");
const { useEmailConfirmation } = await import("@/stores/emailConfirmation");

const Wrapper = ({ children }: { children: ReactNode }) => (
  <NextIntlClientProvider locale="en" messages={messages}>
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {children}
    </QueryClientProvider>
  </NextIntlClientProvider>
);

const stubSession = (emailVerified: boolean | null = null) =>
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        authenticated: true,
        userId: "u1",
        email: "ruben@correo.es",
        emailVerified,
      }),
    }),
  );

const openDialog = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole("button", { name: "Close my account" }));

  return screen.getByRole("alertdialog");
};

beforeEach(() => {
  useEmailConfirmation.setState({ unconfirmed: false });
  stubSession();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("AccountCards", () => {
  it("accountCards_session_offersBothWaysOut", () => {
    render(<AccountCards displayName="Rubén" />, { wrapper: Wrapper });

    expect(screen.getByRole("button", { name: "Sign out" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Sign out on all devices" }),
    ).toBeInTheDocument();
  });

  it("accountCards_email_isShownLeftToRight", async () => {
    const { container } = render(<AccountCards displayName="Rubén" />, {
      wrapper: Wrapper,
    });

    await waitFor(() =>
      expect(container.querySelector('p[dir="ltr"]')).toHaveTextContent(
        "ruben@correo.es",
      ),
    );
  });

  it("accountCards_unconfirmedEmail_saysSoWithoutInventingAConfirmedState", () => {
    useEmailConfirmation.setState({ unconfirmed: true });
    render(<AccountCards displayName="Rubén" />, { wrapper: Wrapper });

    expect(
      screen.getByText("You haven't confirmed this address yet."),
    ).toBeInTheDocument();
  });

  it("accountCards_confirmedEmail_saysSoAndHidesTheResendLink", async () => {
    stubSession(true);
    render(<AccountCards displayName="Rubén" />, { wrapper: Wrapper });

    expect(await screen.findByText("Address confirmed.")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Send me the confirmation link" }),
    ).not.toBeInTheDocument();
  });

  it("accountCards_unconfirmedEmailInTheToken_keepsTheResendLink", async () => {
    stubSession(false);
    render(<AccountCards displayName="Rubén" />, { wrapper: Wrapper });

    await waitFor(() => expect(fetch).toHaveBeenCalled());

    expect(
      screen.getByRole("link", { name: "Send me the confirmation link" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Address confirmed.")).not.toBeInTheDocument();
  });

  it("accountCards_unknownVerification_keepsTheResendLink", async () => {
    render(<AccountCards displayName="Rubén" />, { wrapper: Wrapper });

    await waitFor(() => expect(fetch).toHaveBeenCalled());

    expect(
      screen.getByRole("link", { name: "Send me the confirmation link" }),
    ).toBeInTheDocument();
  });

  it("accountCards_preferences_onlyOfferTheLanguage", () => {
    render(<AccountCards displayName="Rubén" />, { wrapper: Wrapper });

    expect(screen.getByRole("heading", { name: "Language" })).toBeInTheDocument();
    expect(screen.queryByText(/Units/)).not.toBeInTheDocument();
  });

  it("accountCards_signOut_clearsTheSessionThroughTheRouteHandler", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
      json: async () => ({ authenticated: false, userId: null, email: null }),
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<AccountCards displayName="Rubén" />, { wrapper: Wrapper });

    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith("/api/auth/logout", {
        method: "POST",
      }),
    );
    expect(replace).toHaveBeenCalledWith("/");
  });

  it("accountCards_signOutOnAllDevices_callsItsOwnRouteHandler", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
      json: async () => ({ authenticated: false, userId: null, email: null }),
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<AccountCards displayName="Rubén" />, { wrapper: Wrapper });

    await userEvent.click(
      screen.getByRole("button", { name: "Sign out on all devices" }),
    );

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith("/api/auth/logout/all", {
        method: "POST",
      }),
    );
    expect(replace).toHaveBeenCalledWith("/");
  });

  it.each([
    [
      "refused",
      () =>
        Promise.resolve({ ok: false, status: 503, json: async () => ({}) }),
    ],
    ["offline", () => Promise.reject(new TypeError("Failed to fetch"))],
  ])(
    "accountCards_signOutOnAllDevices_%s_saysSoAndLetsYouRetry",
    async (_case, respond) => {
      vi.stubGlobal(
        "fetch",
        vi.fn((path: string) =>
          path === "/api/auth/logout/all"
            ? respond()
            : Promise.resolve({ ok: true, status: 200, json: async () => ({}) }),
        ),
      );
      render(<AccountCards displayName="Rubén" />, { wrapper: Wrapper });
      const everywhere = screen.getByRole("button", {
        name: "Sign out on all devices",
      });

      await userEvent.click(everywhere);

      await waitFor(() => expect(toastError).toHaveBeenCalledOnce());
      expect(replace).not.toHaveBeenCalled();
      expect(everywhere).toBeEnabled();
    },
  );
});

describe("DeleteAccountDialog", () => {
  it("deleteAccountDialog_enumeratesTheFourConsequences", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<DeleteAccountDialog confirmationName="Rubén" />, {
      wrapper: Wrapper,
    });

    const dialog = await openDialog(user);

    expect(within(dialog).getAllByRole("listitem")).toHaveLength(4);
    expect(dialog).toHaveTextContent(
      "Your email address and username will NOT be freed",
    );
    expect(dialog).toHaveTextContent("This can't be undone.");
    expect(dialog).toHaveTextContent("Every session will be closed");
  });

  it("deleteAccountDialog_beforeTyping_keepsTheDestructiveButtonDisabled", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<DeleteAccountDialog confirmationName="Rubén" />, {
      wrapper: Wrapper,
    });

    const dialog = await openDialog(user);

    expect(
      within(dialog).getByRole("button", { name: "Close my account" }),
    ).toBeDisabled();
  });

  it("deleteAccountDialog_wrongText_keepsItDisabled", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<DeleteAccountDialog confirmationName="Rubén" />, {
      wrapper: Wrapper,
    });

    const dialog = await openDialog(user);
    await user.type(within(dialog).getByLabelText("Confirmation"), "ruben");

    expect(
      within(dialog).getByRole("button", { name: "Close my account" }),
    ).toBeDisabled();
  });

  it("deleteAccountDialog_exactText_unlocksAndDeletes", async () => {
    apiFetch.mockResolvedValue(undefined);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<DeleteAccountDialog confirmationName="Rubén" />, {
      wrapper: Wrapper,
    });

    const dialog = await openDialog(user);
    await user.type(within(dialog).getByLabelText("Confirmation"), "Rubén");
    await user.type(within(dialog).getByLabelText("Enter your password to confirm."), "secret1234");
    await user.click(
      within(dialog).getByRole("button", { name: "Close my account" }),
    );

    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("auth/me", {
        method: "DELETE",
        body: JSON.stringify({ password: "secret1234" }),
      }),
    );
  });

  it("deleteAccountDialog_success_clearsCookiesAndSaysGoodbye", async () => {
    apiFetch.mockResolvedValue(undefined);
    const logoutMock = vi.fn().mockResolvedValue({ ok: true, status: 204 });
    vi.stubGlobal("fetch", logoutMock);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<DeleteAccountDialog confirmationName="Rubén" />, {
      wrapper: Wrapper,
    });

    const dialog = await openDialog(user);
    await user.type(within(dialog).getByLabelText("Confirmation"), "Rubén");
    await user.type(within(dialog).getByLabelText("Enter your password to confirm."), "secret1234");
    await user.click(
      within(dialog).getByRole("button", { name: "Close my account" }),
    );

    await waitFor(() =>
      expect(logoutMock).toHaveBeenCalledWith("/api/auth/logout", {
        method: "POST",
      }),
    );
    expect(replace).toHaveBeenCalledWith("/?deleted=1");
  });

  it("deleteAccountDialog_failure_reportsItWithoutNavigatingAway", async () => {
    apiFetch.mockRejectedValue(
      new ApiError({ status: 409, title: "User.AlreadyDeleted" }),
    );
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<DeleteAccountDialog confirmationName="Rubén" />, {
      wrapper: Wrapper,
    });

    const dialog = await openDialog(user);
    await user.type(within(dialog).getByLabelText("Confirmation"), "Rubén");
    await user.type(within(dialog).getByLabelText("Enter your password to confirm."), "secret1234");
    await user.click(
      within(dialog).getByRole("button", { name: "Close my account" }),
    );

    await waitFor(() =>
      expect(within(dialog).getByRole("alert")).toHaveTextContent(
        "This account has already been closed.",
      ),
    );
    expect(replace).not.toHaveBeenCalled();
  });
});
