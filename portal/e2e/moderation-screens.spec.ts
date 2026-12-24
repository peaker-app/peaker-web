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

test.describe("RF-MOD-01 · denunciar", () => {
  test("una ascension ajena se denuncia y confirma con un aviso", async ({ page }) => {
    await signIn(page);
    await page.goto(`/en/ascents/${fixtures.foreignAscentId}`);

    await expect(async () => {
      await page.getByRole("button", { name: "Report ascent" }).click({ timeout: 1000 });
      await expect(page.getByRole("dialog", { name: "Report this ascent" })).toBeVisible({ timeout: 1000 });
    }).toPass();
    const dialog = page.getByRole("dialog", { name: "Report this ascent" });
    await dialog.getByRole("radio", { name: "Personal data published without permission" }).click();
    await dialog.getByRole("button", { name: "Send report" }).click();

    await expect(page.getByText("Report sent. Thanks for letting us know.")).toBeVisible();
    await expect(dialog).toBeHidden();
  });

  test("una foto ya denunciada lo dice en linea, sin error", async ({ page }) => {
    await signIn(page);
    await page.goto(`/en/ascents/${fixtures.foreignAscentId}`);

    await expect(async () => {
      await page.getByRole("button", { name: "Open photo 1" }).click({ timeout: 1000 });
      await page.getByRole("button", { name: "Report photo" }).click({ timeout: 1000 });
      await expect(page.getByRole("dialog", { name: "Report this photo" })).toBeVisible({ timeout: 1000 });
    }).toPass();
    const dialog = page.getByRole("dialog", { name: "Report this photo" });
    await dialog.getByRole("radio", { name: "Spam or unwanted advertising" }).click();
    await dialog.getByRole("button", { name: "Send report" }).click();

    await expect(dialog.getByRole("status")).toHaveText("You'd already reported this content. We're reviewing it.");
    await expect(dialog.getByRole("alert")).toHaveCount(0);
  });

  test("sin sesion no se ofrece denunciar", async ({ page }) => {
    await page.goto(`/en/ascents/${fixtures.foreignAscentId}`);

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(fixtures.peakName);
    await expect(page.getByRole("button", { name: "Report ascent" })).toHaveCount(0);
  });

  test("en tu propia ascension tampoco", async ({ page }) => {
    await signIn(page);
    await page.goto(`/en/ascents/${fixtures.ascentId}`);

    await expect(page.getByRole("button", { name: "Give kudos to this ascent" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Report ascent" })).toHaveCount(0);
  });
});

test.describe("SC-41 · aviso de contenido ilegal", () => {
  test("se llega desde el pie y desde las condiciones de uso", async ({ page }) => {
    await page.goto("/en/legal/terms");

    await expect(page.getByRole("heading", { name: "6. Content moderation" })).toBeVisible();
    await expect(page.getByRole("contentinfo").getByRole("link", { name: "Report illegal content" })).toHaveAttribute(
      "href",
      "/en/legal/report",
    );
    await page.getByRole("main").getByRole("link", { name: "Report illegal content" }).click();
    await expect(page).toHaveURL(/\/en\/legal\/report$/);
  });

  test("marca los campos que faltan y la casilla de buena fe empieza sin marcar", async ({ page }) => {
    await page.goto("/en/legal/report");

    await expect(page.getByRole("checkbox")).not.toBeChecked();
    await page.getByRole("button", { name: "Send notice" }).click();

    await expect(page.getByLabel("Full name")).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByText("To send the notice you need to tick this declaration.")).toBeVisible();
    await expect(page.getByText("Choose a reason.")).toBeVisible();
  });

  test("al enviarlo muestra el acuse con la referencia y le da el foco", async ({ page }) => {
    await page.goto("/en/legal/report");

    await page.getByLabel("Full name").fill("Lucía Gil");
    await page.getByLabel("Email").fill("lucia@correo.es");
    await page.getByLabel("Address of the content").fill(`http://localhost/en/ascents/${fixtures.foreignAscentId}`);
    await page.getByRole("radio", { name: "Intellectual property infringement" }).click();
    await page.getByLabel("Why you think it's illegal").fill("The photo is mine and I never licensed it.");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Send notice" }).click();

    const status = page.getByRole("status");
    await expect(status).toContainText("We've received your notice");
    await expect(status).toContainText(fixtures.noticeReference);
    await expect(status).toBeFocused();
  });
});

test.describe("SC-40 · declaracion de motivos", () => {
  test("la bandeja muestra la decision con su motivo y la via para responder", async ({ page }) => {
    await signIn(page);
    await page.goto("/en/dashboard/notifications");

    const heading = page.getByRole("heading", { name: "We've hidden one of your ascents" });
    const card = page.getByRole("article").filter({ has: heading });
    await expect(heading).toBeVisible();
    await expect(card.getByText("Personal data published without permission")).toBeVisible();
    await expect(card.getByText(fixtures.moderationStatement)).toBeVisible();
    await expect(card.getByText("A notice from a third party")).toBeVisible();
    await expect(card.getByRole("link", { name: "View the ascent" })).toHaveAttribute(
      "href",
      `/en/dashboard/ascents/${fixtures.hiddenAscentId}`,
    );
  });

  test("la ascension oculta avisa a su propietario y enlaza a los motivos", async ({ page }) => {
    await signIn(page);
    await page.goto(`/en/dashboard/ascents/${fixtures.hiddenAscentId}`);

    await expect(page.getByText("This ascent is hidden")).toBeVisible();
    await page.getByRole("link", { name: "See the reasons" }).click();
    await expect(page).toHaveURL(/\/en\/dashboard\/notifications$/);
  });
});
