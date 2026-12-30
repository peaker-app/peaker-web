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

const rankingView = (page: Page) => page.getByRole("tabpanel").locator("table:visible, ol:visible");

test.beforeEach(async ({ context }) => acceptCookies(context));

test.describe("SC-36 · ranking del club", () => {
  test("sin sesión ve a todos con nombre, también el perfil privado, y cambia de métrica y periodo", async ({ page }) => {
    await page.goto(`/en/clubs/${fixtures.clubSlug}`);
    await page.getByRole("tab", { name: "Ranking" }).click();

    const table = rankingView(page);
    await expect(table.getByRole("link", { name: fixtures.followerName })).toBeVisible();
    await expect(table.getByRole("link", { name: fixtures.privateClimberName })).toBeVisible();
    await expect(table.getByText("Peaker account")).toBeVisible();
    await expect(page.getByRole("switch")).toHaveCount(0);

    const asked = page.waitForRequest((request) => request.url().includes("metric=AltitudeMeters&period=AllTime"));
    await page.getByRole("radio", { name: "Accumulated metres" }).click();
    await page.getByRole("radio", { name: "All time" }).click();
    await asked;

    await expect(rankingView(page)).toContainText("20,424 m");
  });

  test("un miembro ve su fila y puede salir del ranking y volver", async ({ page }) => {
    await signIn(page);
    await page.goto(`/en/clubs/${fixtures.ownedClubSlug}`);
    await page.getByRole("tab", { name: "Ranking" }).click();

    await expect(page.getByText("You have not scored in this period yet.")).toBeVisible();
    const toggle = page.getByRole("switch", { name: "Appear in the ranking" });
    await expect(toggle).toBeChecked();

    const hidden = page.waitForRequest(
      (request) => request.method() === "PUT" && request.url().endsWith(`/api/bff/social/clubs/${fixtures.ownedClubId}/members/me/ranking`),
    );
    await toggle.click();
    expect((await hidden).postDataJSON()).toEqual({ visible: false });
    await expect(page.getByText("You do not appear in this ranking. Your figure: 0.")).toBeVisible();
    await expect(toggle).not.toBeChecked();

    await toggle.click();
    await expect(page.getByText("You have not scored in this period yet.")).toBeVisible();
    await expect(toggle).toBeChecked();
  });

  test("en árabe la pestaña conserva los dígitos latinos", async ({ page }) => {
    await page.goto(`/ar/clubs/${fixtures.clubSlug}`);
    await page.getByRole("tab", { name: "الترتيب" }).click();

    const table = rankingView(page);
    await expect(table).toContainText("3");
    await expect(table).not.toContainText(/[٠-٩]/);
  });
});
