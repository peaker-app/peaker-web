import { expect, test, type Page } from "@playwright/test";
import fixtures from "./fixtures.json";
import { acceptCookies } from "./consent";

const signIn = async (page: Page) => {
  await page.goto("/en/login");
  await page.getByLabel("Email or username", { exact: true }).fill(fixtures.validUsername);
  await page.getByLabel("Password", { exact: true }).fill(fixtures.validPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/en$/);
};

test.beforeEach(async ({ context }) => acceptCookies(context));

test.describe("kudos", () => {
  test("en el feed el kudo se marca al instante", async ({ page }) => {
    await signIn(page);
    const firstEntry = page.getByRole("article").first();
    const toggle = firstEntry.getByRole("button", { name: "Give kudos to this ascent" });

    await expect(async () => {
      await toggle.click({ timeout: 1000 });
      await expect(toggle).toHaveAttribute("aria-pressed", "true", { timeout: 1000 });
    }).toPass();
    await expect(firstEntry.getByRole("button", { name: "1 kudo" })).toBeVisible();
  });

  test("sin sesion la ascension invita a entrar y deja ver quien dio kudos", async ({ page }) => {
    await page.goto(`/en/ascents/${fixtures.ascentId}`);

    await expect(page.getByRole("link", { name: "Sign in to give kudos to this ascent" })).toHaveAttribute(
      "href",
      /\/en\/login\?next=/,
    );
    await expect(async () => {
      await page.getByRole("button", { name: "2 kudos" }).click({ timeout: 1000 });
      await expect(page.getByRole("dialog", { name: "Who gave kudos" })).toBeVisible({ timeout: 1000 });
    }).toPass();

    const dialog = page.getByRole("dialog", { name: "Who gave kudos" });
    await expect(dialog.getByRole("link", { name: fixtures.followerName })).toBeVisible();
    await expect(dialog.getByText("Peaker account")).toBeVisible();
  });

  test("en tu propia ascension el kudo esta deshabilitado", async ({ page }) => {
    await signIn(page);
    await page.goto(`/en/ascents/${fixtures.ascentId}`);

    await expect(page.getByRole("button", { name: "Give kudos to this ascent" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "2 kudos" })).toBeEnabled();
  });
});

test.describe("SC-05 · perfil de alguien a quien has bloqueado", () => {
  test("muestra la tarjeta con el aviso y deja desbloquear", async ({ page }) => {
    await signIn(page);
    await page.goto(`/en/climbers/${fixtures.blockedSlug}`);

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(fixtures.blockedName);
    await expect(page.getByText("You've blocked this account")).toBeVisible();
    await expect(page.getByRole("button", { name: /More actions/ })).toHaveCount(0);

    await expect(async () => {
      await page.getByRole("button", { name: "Unblock" }).click({ timeout: 1000 });
      await expect(page.getByText(`You've unblocked ${fixtures.blockedName}.`)).toBeVisible({ timeout: 1000 });
    }).toPass();
  });

  test("sin sesion el mismo perfil no muestra el aviso", async ({ page }) => {
    await page.goto(`/en/climbers/${fixtures.blockedSlug}`);

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(fixtures.blockedName);
    await expect(page.getByText("You've blocked this account")).toHaveCount(0);
  });
});
