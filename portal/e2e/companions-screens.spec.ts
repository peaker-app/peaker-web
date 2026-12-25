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

test.beforeEach(async ({ page }) => {
  await signIn(page);
});

test.describe("SC-13 · etiquetar compañeros", () => {
  test("buscar y elegir un montañero lo envia en companionIds, sin ofrecerte a ti mismo", async ({ page }) => {
    await page.goto(`/en/dashboard/ascents/new?peakId=${fixtures.peakId}`);

    await page.getByLabel("Companions on Peaker").fill("cl");
    await expect(page.getByRole("option", { name: new RegExp(fixtures.privateClimberName) })).toBeVisible();
    await expect(page.getByRole("option", { name: new RegExp(fixtures.climberSlug) })).toHaveCount(0);
    await page.getByRole("option", { name: new RegExp(fixtures.privateClimberName) }).click();
    await expect(page.getByRole("list", { name: "Tagged companions" })).toContainText(fixtures.privateClimberName);

    const submitted = page.waitForRequest(
      (request) => request.method() === "POST" && request.url().endsWith("/api/bff/ascents"),
    );
    await page.getByRole("button", { name: "Save ascent" }).click();

    expect((await submitted).postDataJSON()).toMatchObject({ companionIds: [fixtures.privateUserId] });
  });

  test("una ascension privada desactiva las etiquetas y lo explica", async ({ page }) => {
    await page.goto(`/en/dashboard/ascents/new?peakId=${fixtures.peakId}`);
    await page.getByRole("radio", { name: /^Private/ }).check();

    await expect(page.getByLabel("Companions on Peaker")).toBeDisabled();
    await expect(
      page.getByText("Private ascents can't have tags. Change the visibility to tag your companions."),
    ).toBeVisible();
  });
});

test.describe("SC-12 y SC-14 · etiquetas propias", () => {
  test("el listado resume con quien se subio", async ({ page }) => {
    await page.goto("/en/dashboard/ascents");

    await expect(page.getByText(`with ${fixtures.followerName}`).first()).toBeVisible();
  });

  test("el detalle enlaza a los etiquetados y no ofrece quitarse", async ({ page }) => {
    await page.goto(`/en/dashboard/ascents/${fixtures.ascentId}`);

    const tags = page.locator("section").filter({ has: page.getByRole("heading", { name: "With" }) });
    await expect(tags.getByRole("link", { name: fixtures.followerName })).toHaveAttribute(
      "href",
      `/en/climbers/${fixtures.followerSlug}`,
    );
    await expect(page.getByRole("button", { name: "Remove me from this ascent" })).toHaveCount(0);
  });
});

test.describe("SC-06 · quitarse de una etiqueta", () => {
  test("quien sale etiquetado puede quitarse tras confirmarlo", async ({ page }) => {
    await page.goto(`/en/ascents/${fixtures.foreignAscentId}`);

    await page.getByRole("button", { name: "Remove me from this ascent" }).click();
    const removed = page.waitForRequest(
      (request) =>
        request.method() === "DELETE" &&
        request.url().endsWith(`/api/bff/ascents/${fixtures.foreignAscentId}/companions/me`),
    );
    await page.getByRole("alertdialog").getByRole("button", { name: "Remove me from this ascent" }).click();

    await removed;
    await expect(page.getByText("You no longer appear in this ascent.")).toBeVisible();
  });
});

test.describe("SC-33 y SC-05 · etiquetas en el feed y en el perfil", () => {
  test("el feed dice con quien se hizo la ascension", async ({ page }) => {
    await page.goto("/en/dashboard/feed");

    await expect(page.getByText(`with ${fixtures.privateClimberName}`)).toBeVisible();
  });

  test("la pestaña En las que sale lista las ascensiones de otros con su autor", async ({ page }) => {
    await page.goto(`/en/climbers/${fixtures.climberSlug}`);

    await page.getByRole("tab", { name: "Tagged in" }).click();

    await expect(page.getByText(`Logged by ${fixtures.followerName}`)).toBeVisible();
    await expect(page.getByRole("tabpanel").getByRole("link", { name: new RegExp(fixtures.peakName) })).toHaveAttribute(
      "href",
      `/en/ascents/${fixtures.foreignAscentId}`,
    );
  });
});

test.describe("SC-40 · aviso de etiqueta", () => {
  test("el aviso dice quien te etiqueto y lleva a la ascension", async ({ page }) => {
    await page.goto("/en/dashboard/notifications");

    await expect(
      page.getByRole("link", { name: `${fixtures.followerName} tagged you in their ascent of ${fixtures.peakName}` }),
    ).toHaveAttribute("href", `/en/ascents/${fixtures.foreignAscentId}`);
  });
});
