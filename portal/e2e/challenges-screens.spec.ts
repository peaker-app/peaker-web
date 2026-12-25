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

const monthLabel = (offset: number): string => {
  const now = new Date();

  return new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1)),
  );
};

test.beforeEach(async ({ context }) => acceptCookies(context));

test.describe("SC-42 · retos del mes", () => {
  test("separa este mes del siguiente, con mi progreso y apuntarme", async ({ page }) => {
    await signIn(page);
    await page.goto("/en/dashboard/challenges");

    const thisMonth = page.locator("section").filter({ has: page.getByRole("heading", { name: "This month" }) });
    await expect(page.getByRole("heading", { name: `Climb 5 summits in ${monthLabel(0)}` })).toBeVisible();
    await expect(thisMonth.getByRole("progressbar", { name: "Progress" })).toHaveAttribute("aria-valuenow", "3");
    await expect(page.getByRole("heading", { name: `Climb 3 peaks of 3,000 m or higher in ${monthLabel(1)}` })).toBeVisible();

    const joined = page.waitForRequest(
      (request) => request.method() === "POST" && request.url().endsWith(`/api/bff/social/challenges/${fixtures.upcomingChallengeId}/participants`),
    );
    await page.getByRole("button", { name: "Join" }).click();
    await joined;
  });
});

test.describe("SC-43 · administración de retos", () => {
  test("sin el rol de admin no hay enlace y la pantalla da 404", async ({ page }) => {
    await signIn(page);
    await page.goto("/en/dashboard");

    await expect(page.getByRole("link", { name: "Admin · Challenges" })).toHaveCount(0);
    const response = await page.goto("/en/dashboard/admin/challenges");
    expect(response?.status()).toBe(404);
  });

  test("un admin publica un reto con el título generado y puede retirarlo", async ({ page, isMobile }) => {
    await signIn(page, fixtures.adminUsername);
    await page.goto("/en/dashboard");
    test.skip(isMobile, "El enlace del menu lateral vive en la hoja en movil");
    await page.getByRole("link", { name: "Admin · Challenges" }).click();
    await expect(page).toHaveURL(/\/en\/dashboard\/admin\/challenges$/);

    await page.getByRole("radio", { name: "Peaks above an altitude" }).click();
    await expect(page.getByText(`It will be published as: “Climb 5 peaks of 3,000 m or higher in ${monthLabel(0)}”`)).toBeVisible();
    const published = page.waitForRequest((request) => request.method() === "POST" && request.url().endsWith("/api/bff/admin/social/challenges"));
    await page.getByRole("button", { name: "Publish challenge" }).click();
    expect((await published).postDataJSON()).toMatchObject({ kind: "PeaksAboveAltitude", target: 5, minAltitudeMeters: 3000 });

    await expect(page.getByRole("button", { name: "Edit goal" }).first()).toBeDisabled();
    await page.getByRole("button", { name: "Withdraw" }).first().click();
    const withdrawn = page.waitForRequest(
      (request) => request.method() === "DELETE" && request.url().endsWith(`/api/bff/admin/social/challenges/${fixtures.currentChallengeId}`),
    );
    await page.getByRole("alertdialog").getByRole("button", { name: "Withdraw" }).click();
    await withdrawn;
  });
});

test.describe("SC-36 · retos del club", () => {
  test("la pestaña Retos cuenta a los miembros y los lista con su progreso", async ({ page }) => {
    await page.goto(`/en/clubs/${fixtures.clubSlug}`);
    await page.getByRole("tab", { name: "Challenges" }).click();

    await expect(page.getByText("3 members taking part · 1 completed it")).toBeVisible();
    await page.getByRole("button", { name: "Show members" }).click();

    await expect(page.getByText(fixtures.followerName)).toBeVisible();
    await expect(page.getByText("Peaker account")).toBeVisible();
    await expect(page.getByRole("tabpanel").getByRole("progressbar")).toHaveCount(2);
  });
});

test.describe("SC-05 y SC-40 · insignias", () => {
  test("el perfil muestra las insignias del montañero", async ({ page }) => {
    await page.goto(`/en/climbers/${fixtures.climberSlug}`);

    await expect(page.getByRole("heading", { name: "Badges" })).toBeVisible();
    await expect(page.getByText(`Climb 5 summits in ${monthLabel(0)}`)).toBeVisible();
  });

  test("la bandeja avisa de la insignia y lleva a los retos", async ({ page }) => {
    await signIn(page);
    await page.goto("/en/dashboard/notifications");

    await expect(page.getByRole("link", { name: "You earned the badge: Climb 1 peak that's new to you in January 2027" })).toHaveAttribute(
      "href",
      "/en/dashboard/challenges",
    );
  });
});
