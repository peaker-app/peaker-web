import { expect, test, type Page } from "@playwright/test";
import fixtures from "./fixtures.json";
import { acceptCookies } from "./consent";

const signIn = async (page: Page, username = fixtures.validUsername) => {
  await page.goto("/en/login");
  await page.getByLabel("Email or username", { exact: true }).fill(username);
  await page.getByLabel("Password", { exact: true }).fill(fixtures.validPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/en$/);
};

const entryTitle = (peak: string) => `${fixtures.followerName} climbed ${peak}`;

test.beforeEach(async ({ context }) => acceptCookies(context));

test.describe("SC-33 · el feed es la home con sesion", () => {
  test("sin sesion la home sigue siendo la landing", async ({ page }) => {
    await page.goto("/en");

    await expect(page.getByText("Why Peaker")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "Feed" })).toHaveCount(0);
  });

  test("el login lleva a la home, que muestra el feed sin cambiar la URL", async ({ page }) => {
    await signIn(page);

    await expect(page.getByRole("heading", { level: 1, name: "Feed" })).toBeVisible();
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("omite lo que ascent-service ya no deja ver y marca las de solo seguidores", async ({ page }) => {
    await signIn(page);

    await expect(page.getByRole("article")).toHaveCount(3);
    await expect(page.getByRole("article", { name: entryTitle(fixtures.peakName) })).toHaveCount(2);
    await expect(page.getByText("Followers only", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("link", { name: entryTitle(fixtures.peakName) }).first(),
    ).toHaveAttribute("href", `/en/ascents/${fixtures.ascentId}`);
  });

  test("mis ascensiones salen entre las demas, tambien las privadas y sin poder darme kudos", async ({ page }) => {
    await signIn(page);

    const mine = page.getByRole("article", { name: `${fixtures.climberName} climbed ${fixtures.peakName}` });
    await expect(mine).toHaveCount(1);
    await expect(mine.getByText("Private", { exact: true })).toBeVisible();
    await expect(mine.getByRole("button", { name: "Give kudos to this ascent" })).toBeDisabled();
    await expect(
      page.getByRole("article").first().getByRole("button", { name: "Give kudos to this ascent" }),
    ).toBeEnabled();
    await expect(page.getByRole("region", { name: "Who to follow" })).toHaveCount(0);
  });

  test("si solo hay ascensiones mias, debajo propone a quien seguir", async ({ page }) => {
    await signIn(page, fixtures.adminUsername);

    const mine = await page.getByRole("article").boundingBox();
    const suggestions = page.getByRole("region", { name: "Who to follow" });
    await expect(suggestions).toBeVisible();
    expect((await suggestions.boundingBox())?.y).toBeGreaterThanOrEqual((mine?.y ?? 0) + (mine?.height ?? 0));
  });

  test("la etiqueta de visibilidad va debajo de la fecha y no quita ancho al texto", async ({ page }) => {
    await signIn(page);

    const entry = page.getByRole("article").filter({ hasText: "Followers only" });
    const date = await entry.locator("p").first().boundingBox();
    const badge = await entry.getByText("Followers only", { exact: true }).boundingBox();
    const publicDate = await page.getByRole("article").first().locator("p").first().boundingBox();

    expect(badge?.x).toBe(date?.x);
    expect(badge?.y).toBeGreaterThanOrEqual((date?.y ?? 0) + (date?.height ?? 0));
    expect(date?.width).toBe(publicDate?.width);
  });

  test("la etiqueta de visibilidad no se estira en el feed ni en la ficha propia", async ({ page }) => {
    await signIn(page);

    const inFeed = await page.getByText("Followers only", { exact: true }).boundingBox();

    await page.goto(`/en/dashboard/ascents/${fixtures.ascentId}`);

    const inDetail = await page
      .locator("main")
      .getByText("Public", { exact: true })
      .boundingBox();

    expect(inFeed?.height).toBeLessThan(32);
    expect(inDetail?.width).toBeLessThan(80);
  });

  test("cargar mas trae la pagina siguiente, la anuncia y lleva el foco a la primera nueva", async ({ page }) => {
    await signIn(page);

    const older = page.getByRole("article", { name: entryTitle(fixtures.feedOlderPeakName) });
    await expect(async () => {
      await page.getByRole("button", { name: "Load more" }).click({ timeout: 1000 });
      await expect(older).toBeVisible({ timeout: 1000 });
    }).toPass();
    await expect(older).toBeFocused();
    await expect(page.getByText("1 new entry")).toBeAttached();
    await expect(page.getByRole("button", { name: "Load more" })).toHaveCount(0);
  });

  test("el sidebar marca Feed como la seccion actual", async ({ page, isMobile }) => {
    test.skip(isMobile, "En movil el sidebar vive en un panel lateral");
    await signIn(page);

    await expect(page.getByRole("link", { name: "Feed" })).toHaveAttribute("aria-current", "page");
  });

  test("el feed tambien vive en el panel", async ({ page }) => {
    await signIn(page);
    await page.goto("/en/dashboard/feed");

    await expect(page.getByRole("heading", { level: 1, name: "Feed" })).toBeVisible();
  });
});
