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

const openMenu = async (page: Page) => {
  const menu = page.getByRole("dialog", { name: "Menu" });

  await expect(async () => {
    await page.getByRole("button", { name: "Open menu" }).click({ timeout: 1000 });
    await expect(menu).toBeVisible({ timeout: 1000 });
  }).toPass();

  return menu;
};

const panelPaths = ["/en", "/en/dashboard", "/en/dashboard/ascents", "/en/dashboard/collections", "/en/dashboard/settings/account"];

test.beforeEach(async ({ context }) => acceptCookies(context));

for (const width of [390, 800]) {
  test.describe(`menu unico a ${width} px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("el panel no tiene un segundo boton de navegacion", async ({ page }) => {
      await signIn(page);

      for (const path of panelPaths) {
        await page.goto(path);

        await expect(page.getByRole("button", { name: "Open menu" })).toHaveCount(1);
        await expect(page.getByRole("button", { name: "Main navigation" })).toHaveCount(0);
        await expect(page.getByText("Main navigation")).toHaveCount(0);
      }
    });

    test("ensena primero Explorar y debajo el espacio propio", async ({ page }) => {
      await signIn(page);
      const menu = await openMenu(page);

      await expect(menu.getByRole("heading")).toHaveText(["Menu", "Explore", "Your space"]);
      await expect(menu.getByRole("navigation", { name: "Explore" }).getByRole("link")).toHaveText([
        "Peaks",
        "Nearby",
        "Most climbed",
        "Climbers",
        "Clubs",
      ]);
      await expect(menu.getByRole("navigation", { name: "Your space" }).getByRole("link", { name: "Feed" })).toHaveAttribute(
        "aria-current",
        "page",
      );
    });

    for (const [name, url] of [
      ["My ascents", /\/en\/dashboard\/ascents$/],
      ["Collections", /\/en\/dashboard\/collections$/],
      ["Account", /\/en\/dashboard\/settings\/account$/],
      ["Peaks", /\/en\/peaks$/],
    ] as const) {
      test(`lleva a ${name} y se cierra al pulsar`, async ({ page }) => {
        await signIn(page);
        const menu = await openMenu(page);

        await menu.getByRole("link", { name, exact: true }).click();

        await expect(page).toHaveURL(url);
        await expect(menu).toHaveCount(0);
      });
    }

    test("cierra la sesion desde el final del menu y vuelve a la landing", async ({ page }) => {
      await signIn(page);
      await page.goto("/en/dashboard/ascents");
      const menu = await openMenu(page);

      await menu.getByRole("button", { name: "Sign out", exact: true }).click();

      await expect(page).toHaveURL(/\/en$/);
      await expect(page.getByText("Why Peaker")).toBeVisible();
      await expect(menu).toHaveCount(0);
      await expect((await openMenu(page)).getByRole("link", { name: "Sign in" })).toBeVisible();
    });

    test("sin sesion ofrece entrar y no ensena el espacio propio", async ({ page }) => {
      await page.goto("/en/peaks");
      const menu = await openMenu(page);

      await expect(menu.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/en/login");
      await expect(menu.getByRole("link", { name: "Create account" })).toHaveAttribute("href", "/en/register");
      await expect(menu.getByText("Your space")).toHaveCount(0);
      await expect(menu.getByRole("button", { name: "Sign out" })).toHaveCount(0);
    });

    test("un admin conserva la entrada de administracion", async ({ page }) => {
      await signIn(page, fixtures.adminUsername);
      const menu = await openMenu(page);

      await expect(menu.getByRole("link", { name: "Admin · Challenges" })).toHaveAttribute("href", "/en/dashboard/admin/challenges");
    });
  });
}

test.describe("menu en escritorio", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("sigue la barra lateral y no hay boton de menu", async ({ page }) => {
    await signIn(page);
    await page.goto("/en/dashboard");

    await expect(page.getByRole("complementary").getByRole("link", { name: "My ascents" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Open menu" })).toHaveCount(0);
  });
});
