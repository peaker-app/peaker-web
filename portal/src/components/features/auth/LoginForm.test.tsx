import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IntlWrapper } from "@/test/IntlWrapper";

const replace = vi.fn();

vi.mock("@/hooks/useFreshNavigation", () => ({ useFreshNavigation: () => replace }));

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

const { LoginForm } = await import("./LoginForm");
const { useEmailConfirmation } = await import("@/stores/emailConfirmation");

const respondWith = (status: number, body: unknown = {}) =>
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: status < 400,
      status,
      json: async () => body,
    }),
  );

const signIn = async (identifier = "ruben", password = "secret1234") => {
  await userEvent.type(screen.getByLabelText("Email or username"), identifier);
  await userEvent.type(screen.getByLabelText("Password"), password);
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("LoginForm", () => {
  it("loginForm_singleIdentifierField_coversEmailAndUsername", () => {
    render(<LoginForm />, { wrapper: IntlWrapper });

    expect(screen.getByLabelText("Email or username")).toBeInTheDocument();
    expect(screen.queryByLabelText("Email address")).toBeNull();
  });

  it("loginForm_identifierField_isLeftToRightEvenInArabic", () => {
    render(<LoginForm />, {
      wrapper: ({ children }) => (
        <IntlWrapper locale="ar">{children}</IntlWrapper>
      ),
    });

    expect(
      screen.getByLabelText("البريد الإلكتروني أو اسم المستخدم"),
    ).toHaveAttribute("dir", "ltr");
  });

  it("loginForm_validCredentials_sendsTheIdentifierUntouched", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 204 });
    vi.stubGlobal("fetch", fetchMock);
    render(<LoginForm />, { wrapper: IntlWrapper });

    await signIn("  Ruben@Correo.ES  ");

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({
      identifier: "  Ruben@Correo.ES  ",
      password: "secret1234",
    });
  });

  it("loginForm_success_navigatesHomeWhereTheFeedIsByDefault", async () => {
    respondWith(204);
    render(<LoginForm />, { wrapper: IntlWrapper });

    await signIn();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
  });

  it("loginForm_success_dropsTheUnconfirmedMarkOfWhoeverUsedTheBrowserBefore", async () => {
    useEmailConfirmation.setState({ unconfirmed: true });
    respondWith(204);
    render(<LoginForm />, { wrapper: IntlWrapper });

    await signIn();

    await waitFor(() =>
      expect(useEmailConfirmation.getState().unconfirmed).toBe(false),
    );
  });

  it("loginForm_rejectedCredentials_leavesTheUnconfirmedMarkAlone", async () => {
    useEmailConfirmation.setState({ unconfirmed: true });
    respondWith(401);
    render(<LoginForm />, { wrapper: IntlWrapper });

    await signIn();

    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
    expect(useEmailConfirmation.getState().unconfirmed).toBe(true);
  });

  it("loginForm_successWithSafeNext_honoursTheDestination", async () => {
    respondWith(204);
    render(<LoginForm next="/en/dashboard/ascents" />, { wrapper: IntlWrapper });

    await signIn();

    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith("/dashboard/ascents"),
    );
  });

  it("loginForm_rejectedCredentials_showsOneGenericMessage", async () => {
    respondWith(401, { title: "User.InvalidCredentials" });
    render(<LoginForm />, { wrapper: IntlWrapper });

    await signIn();

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Those credentials aren't valid.",
      ),
    );
  });

  it("loginForm_rejectedCredentials_neverBlamesAField", async () => {
    respondWith(401, { title: "User.InvalidCredentials" });
    render(<LoginForm />, { wrapper: IntlWrapper });

    await signIn();

    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
    expect(screen.getByLabelText("Email or username")).not.toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByLabelText("Password")).not.toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("loginForm_rejectedCredentials_returnsFocusToTheIdentifier", async () => {
    respondWith(401, { title: "User.InvalidCredentials" });
    render(<LoginForm />, { wrapper: IntlWrapper });

    await signIn();

    await waitFor(() =>
      expect(screen.getByLabelText("Email or username")).toHaveFocus(),
    );
  });

  it("loginForm_rateLimited_disablesTheButton", async () => {
    respondWith(429);
    render(<LoginForm />, { wrapper: IntlWrapper });

    await signIn();

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Sign in" })).toBeDisabled(),
    );
  });

  it("loginForm_withoutNetwork_explainsItInsteadOfStayingSilent", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    render(<LoginForm />, { wrapper: IntlWrapper });

    await signIn();

    expect(await screen.findByRole("alert")).toHaveTextContent("Something went wrong. Please try again.");
  });

  it("loginForm_emptyFields_reportBothAsRequired", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<LoginForm />, { wrapper: IntlWrapper });

    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() =>
      expect(screen.getAllByText("This field is required.")).toHaveLength(2),
    );
    expect(screen.getByLabelText("Email or username")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("loginForm_spanishLocale_translatesTheRequiredMessage", async () => {
    vi.stubGlobal("fetch", vi.fn());
    render(<LoginForm />, {
      wrapper: ({ children }) => (
        <IntlWrapper locale="es">{children}</IntlWrapper>
      ),
    });

    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));

    await waitFor(() =>
      expect(screen.getAllByText("Este campo es obligatorio.")).toHaveLength(2),
    );
  });

  it("loginForm_serverError_showsTheStatusFallback", async () => {
    respondWith(503, {});
    render(<LoginForm />, { wrapper: IntlWrapper });

    await signIn();

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Service temporarily unavailable.",
      ),
    );
  });
});
