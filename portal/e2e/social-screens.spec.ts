import { expect, test, type Page } from "@playwright/test";
import fixtures from "./fixtures.json";
import { acceptCookies } from "./consent";

const signIn = async (page: Page) => {
  await page.goto("/en/login");
  await page.getByLabel("Email or username", { exact: true }).fill(fixtures.validUsername);
  await page.getByLabel("Password", { exact: true }).fill(fixtures.validPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/en\/dashboard$/);
};

test.beforeEach(async ({ context }) => acceptCookies(context));

test.describe("SC-30 · buscador de montañeros", () => {
  test("busca desde dos caracteres y marca los perfiles privados", async ({ page }) => {
    await page.goto("/en/climbers");

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Climbers");
    await page.getByRole("searchbox").fill("cl");

    await expect(page.getByRole("link", { name: fixtures.privateClimberName })).toBeVisible();
    await expect(page.getByText("Private profile")).toHaveCount(1);
    await expect(page).toHaveURL(/\/en\/climbers\?q=cl$/);
  });

  test("sin coincidencias lo dice con la busqueda", async ({ page }) => {
    await page.goto(`/en/climbers?q=${fixtures.emptyQuery}`);

    await expect(page.getByText(`No one matches “${fixtures.emptyQuery}”`)).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("la cabecera enlaza al buscador", async ({ page, isMobile }) => {
    test.skip(isMobile, "En movil la navegacion vive en el menu lateral");
    await page.goto("/en/peaks");

    await page.getByRole("banner").getByRole("link", { name: "Climbers" }).click();

    await expect(page).toHaveURL(/\/en\/climbers$/);
  });
});

test.describe("SC-05 · perfil cerrado y seguir", () => {
  test("un visitante ve la tarjeta del perfil privado y se le pide entrar", async ({
    page,
  }) => {
    await page.goto(`/en/climbers/${fixtures.privateSlug}`);

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      fixtures.privateClimberName,
    );
    await expect(page.getByText("This profile is private")).toBeVisible();
    await expect(page.getByText("3 followers")).toBeVisible();
    await expect(page.getByRole("link", { name: "3 followers" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Request to follow" })).toHaveAttribute(
      "href",
      /\/en\/login\?next=/,
    );
  });

  test("un perfil publico enlaza a sus listas", async ({ page }) => {
    await page.goto(`/en/climbers/${fixtures.climberSlug}`);

    await expect(page.getByRole("link", { name: "3 followers" })).toHaveAttribute(
      "href",
      `/en/climbers/${fixtures.climberSlug}/followers`,
    );
  });

  test("con sesion se solicita seguir a un perfil privado", async ({ page }) => {
    await signIn(page);
    await page.goto(`/en/climbers/${fixtures.privateSlug}`);

    await page.getByRole("button", { name: "Request to follow" }).click();

    await expect(page.getByRole("button", { name: "Requested" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page).toHaveURL(new RegExp(`/en/climbers/${fixtures.privateSlug}$`));
  });
});

test.describe("SC-31 · seguidores y seguidos", () => {
  test("la lista compone las tarjetas y marca la pestaña activa", async ({ page }) => {
    await page.goto(`/en/climbers/${fixtures.climberSlug}/followers`);

    await expect(page.getByRole("link", { name: fixtures.followerName })).toBeVisible();
    await expect(page.getByRole("link", { name: "Followers", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("la lista de un perfil cerrado es un 404 para quien no lo sigue", async ({ page }) => {
    await page.goto(`/en/climbers/${fixtures.privateSlug}/followers`);

    await expect(page.getByRole("heading", { name: "This page doesn't exist" })).toBeVisible();
  });
});

test.describe("SC-32 · solicitudes", () => {
  test("aceptar quita la fila al momento", async ({ page }) => {
    await signIn(page);
    await page.goto("/en/dashboard/requests");

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Follow requests");
    await page
      .getByRole("button", { name: `Accept ${fixtures.followerName}'s request` })
      .click();

    await expect(page.getByRole("link", { name: fixtures.followerName })).toHaveCount(0);
  });

  test("la pestaña de enviadas explica cuando hay solicitudes", async ({ page }) => {
    await signIn(page);
    await page.goto("/en/dashboard/requests?tab=sent");

    await expect(page.getByText("You have no sent requests")).toBeVisible();
  });
});
