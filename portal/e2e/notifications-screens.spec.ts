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

test.describe("SC-40 · bandeja completa", () => {
  test("la campana de la cabecera dice cuantas hay sin leer y lleva a la bandeja", async ({ page, isMobile }) => {
    test.skip(isMobile, "En movil la campana vive en el menu lateral");
    await signIn(page);

    await page.getByRole("banner").getByRole("link", { name: "Notifications, 2 unread" }).click();

    await expect(page).toHaveURL(/\/en\/dashboard\/notifications$/);
  });

  test("el menu movil enlaza a la bandeja con el contador", async ({ page, isMobile }) => {
    test.skip(!isMobile, "Solo en movil");
    await signIn(page);

    const menu = page.getByRole("dialog");
    await expect(async () => {
      await page.getByRole("button", { name: "Open menu" }).click();
      await expect(menu).toBeVisible({ timeout: 1000 });
    }).toPass();

    const entry = menu.getByRole("link", { name: /Notifications/ });
    await expect(entry).toHaveAttribute("href", "/en/dashboard/notifications");
    await expect(entry).toContainText("2 unread notifications");
  });

  test("la bandeja mezcla avisos sociales y de moderacion y marca la no leida", async ({ page }) => {
    await signIn(page);
    await page.goto("/en/dashboard/notifications");

    const kudo = page.getByRole("link", { name: `${fixtures.followerName} gave kudos to your ascent of ${fixtures.peakName}` });
    await expect(kudo).toHaveAttribute("href", `/en/dashboard/ascents/${fixtures.ascentId}`);
    await expect(page.getByRole("link", { name: `${fixtures.followerName} started following you` })).toHaveAttribute(
      "href",
      `/en/climbers/${fixtures.followerSlug}`,
    );
    await expect(page.getByRole("heading", { name: "We've hidden one of your ascents" })).toBeVisible();

    await page.getByRole("button", { name: "Mark all as read" }).click();

    await expect(page.getByText("All notifications are read.")).toBeAttached();
  });

  test("abrir una notificacion lleva a su origen", async ({ page }) => {
    await signIn(page);
    await page.goto("/en/dashboard/notifications");

    await page.getByRole("link", { name: `${fixtures.followerName} gave kudos to your ascent of ${fixtures.peakName}` }).click();

    await expect(page).toHaveURL(new RegExp(`/en/dashboard/ascents/${fixtures.ascentId}$`));
  });
});
