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

test.describe("RF-INT-03/05 · hilo de comentarios", () => {
  test("un script en un comentario se pinta como texto y no se ejecuta", async ({ page }) => {
    await page.goto(`/en/ascents/${fixtures.foreignAscentId}`);

    const thread = page.locator("#comments");
    await expect(thread.getByRole("heading", { name: "1 comment" })).toBeVisible();
    await expect(thread.getByText(fixtures.scriptComment)).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __pwned?: boolean }).__pwned)).toBeUndefined();
  });

  test("sin sesion invita a entrar para comentar", async ({ page }) => {
    await page.goto(`/en/ascents/${fixtures.foreignAscentId}`);

    await expect(page.getByRole("link", { name: "Sign in to comment" })).toHaveAttribute("href", /\/en\/login\?next=/);
    await expect(page.getByLabel("Write a comment")).toHaveCount(0);
    await expect(page.locator("#comments").getByRole("button", { name: "Report", exact: true })).toHaveCount(0);
  });

  test("con sesion se comenta y se anuncia", async ({ page }) => {
    await signIn(page);
    await page.goto(`/en/ascents/${fixtures.foreignAscentId}`);

    const field = page.getByLabel("Write a comment");
    await field.fill("Great day out!");
    await page.getByRole("button", { name: "Post" }).click();

    await expect(page.getByText("Comment posted.")).toBeAttached();
    await expect(field).toHaveValue("");
  });

  test("comentar vacio marca el campo sin enviar", async ({ page }) => {
    await signIn(page);
    await page.goto(`/en/ascents/${fixtures.foreignAscentId}`);

    await page.getByRole("button", { name: "Post" }).click();

    await expect(page.getByLabel("Write a comment")).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByText("Write something before posting.")).toBeVisible();
  });

  test("un comentario ajeno se puede denunciar", async ({ page }) => {
    await signIn(page);
    await page.goto(`/en/ascents/${fixtures.foreignAscentId}`);

    await expect(async () => {
      await page.locator("#comments").getByRole("button", { name: "Report", exact: true }).click({ timeout: 1000 });
      await expect(page.getByRole("dialog", { name: "Report this comment" })).toBeVisible({ timeout: 1000 });
    }).toPass();
  });
});

test.describe("RF-INT-04 · el dueño borra comentarios ajenos", () => {
  test("en su ascension borra uno ajeno tras confirmar", async ({ page }) => {
    await signIn(page);
    await page.goto(`/en/dashboard/ascents/${fixtures.ascentId}`);

    const thread = page.locator("#comments");
    await expect(thread.getByRole("button", { name: "Edit" })).toHaveCount(0);
    await expect(async () => {
      await thread.getByRole("button", { name: "Delete" }).click({ timeout: 1000 });
      await expect(page.getByRole("alertdialog")).toBeVisible({ timeout: 1000 });
    }).toPass();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();

    await expect(page.getByText("Comment deleted.")).toBeAttached();
  });
});

test.describe("SC-33 · contador de comentarios", () => {
  test("cada entrada del feed enlaza al hilo", async ({ page }) => {
    await signIn(page);

    const firstEntry = page.getByRole("article").first();
    await expect(firstEntry.getByRole("link", { name: "Comment", exact: true })).toHaveAttribute(
      "href",
      /\/en\/ascents\/[0-9a-f-]{36}#comments$/,
    );
  });
});
