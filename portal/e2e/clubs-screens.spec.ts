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

test.describe("SC-35 · buscador de clubes", () => {
  test("sin termino lista los clubes y marca los privados", async ({ page }) => {
    await page.goto("/en/clubs");

    await expect(page.getByRole("heading", { level: 1, name: "Clubs" })).toBeVisible();
    await expect(page.getByRole("link", { name: fixtures.clubName })).toHaveAttribute("href", `/en/clubs/${fixtures.clubSlug}`);
    const privateCard = page.getByRole("listitem").filter({ hasText: fixtures.privateClubName });
    await expect(privateCard.getByText("Private")).toBeVisible();
  });

  test("sin coincidencias ofrece crear uno", async ({ page }) => {
    await page.goto(`/en/clubs?q=${fixtures.emptyQuery}`);

    await expect(page.getByText(`No club matches “${fixtures.emptyQuery}”`)).toBeVisible();
    await expect(page.getByRole("link", { name: "Create club" }).last()).toHaveAttribute("href", /\/en\/dashboard\/clubs\/new$/);
  });

  test("la cabecera enlaza a los clubes", async ({ page, isMobile }) => {
    test.skip(isMobile, "En movil la navegacion vive en el menu lateral");
    await page.goto("/en/peaks");

    await page.getByRole("banner").getByRole("link", { name: "Clubs" }).click();

    await expect(page).toHaveURL(/\/en\/clubs$/);
  });
});

test.describe("SC-36 · ficha del club", () => {
  test("un club publico muestra descripcion, cifras, miembros y datos estructurados", async ({ page }) => {
    await page.goto(`/en/clubs/${fixtures.clubSlug}`);

    await expect(page.getByRole("heading", { level: 1, name: fixtures.clubName })).toBeVisible();
    await expect(page.getByText(fixtures.clubDescription)).toBeVisible();
    await expect(page.getByText("1 peak · 4 ascents")).toBeVisible();
    await page.getByRole("tab", { name: "Members" }).click();
    await expect(page.getByText(fixtures.followerName)).toBeVisible();
    await expect(page.getByText("Peaker account")).toBeVisible();
    await expect(page.getByRole("link", { name: "Sign in to join" })).toHaveAttribute("href", /\/en\/login\?next=/);
    const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(jsonLd.some((text) => text.includes('"SportsOrganization"'))).toBe(true);
  });

  test("la pestana de picos enlaza cada pico y dice quien lo ha subido", async ({ page }) => {
    await page.goto(`/en/clubs/${fixtures.clubSlug}`);

    const peakLink = page.getByRole("link", { name: fixtures.peakName }).locator("visible=true");
    await expect(peakLink).toHaveAttribute("href", `/en/peaks/${fixtures.peakId}`);
    await page.getByRole("button", { name: `See who has climbed ${fixtures.peakName}` }).locator("visible=true").click();
    const dialog = page.getByRole("dialog", { name: `Who has climbed ${fixtures.peakName}` });
    await expect(dialog.getByText(fixtures.followerName)).toBeVisible();
    await expect(dialog.getByText("Peaker account")).toBeVisible();
    await expect(dialog.getByText("And 1 more member we can't show you.")).toBeVisible();
  });

  test("en arabe las pestanas empiezan por la derecha", async ({ page }) => {
    await page.goto(`/ar/clubs/${fixtures.clubSlug}`);

    const list = await page.getByRole("tablist").boundingBox();
    const first = await page.getByRole("tab").first().boundingBox();
    const second = await page.getByRole("tab").nth(1).boundingBox();

    expect((first?.x ?? 0) + (first?.width ?? 0)).toBeCloseTo((list?.x ?? 0) + (list?.width ?? 0), 0);
    expect(second?.x ?? 0).toBeLessThan(first?.x ?? 0);
  });

  test("la actividad reutiliza el feed y pide entrar para dar kudos", async ({ page }) => {
    await page.goto(`/en/clubs/${fixtures.clubSlug}`);

    await page.getByRole("tab", { name: "Activity" }).click();

    await expect(page.getByRole("link", { name: `${fixtures.followerName} climbed ${fixtures.peakName}` })).toBeVisible();
    await expect(page.getByRole("link", { name: "Sign in to give kudos to this ascent" })).toHaveAttribute("href", /\/en\/login\?next=/);
  });

  test("un club privado solo ensena la tarjeta y no se indexa", async ({ page }) => {
    await page.goto(`/en/clubs/${fixtures.privateClubSlug}`);

    await expect(page.getByText("Private club", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Members" })).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("un club que no existe es un 404", async ({ page }) => {
    await page.goto("/en/clubs/no-existe");

    await expect(page.getByRole("heading", { name: "This page doesn't exist" })).toBeVisible();
  });

  test("con sesion se une a un club abierto", async ({ page }) => {
    await signIn(page);
    await page.goto(`/en/clubs/${fixtures.clubSlug}`);

    await page.getByRole("button", { name: "Join" }).click();

    await expect(page.getByText(`You've joined ${fixtures.clubName}.`)).toBeAttached();
  });

  test("el propietario ve los enlaces de gestion y no se denuncia a si mismo", async ({ page }) => {
    await signIn(page);
    await page.goto(`/en/clubs/${fixtures.ownedClubSlug}`);

    await expect(page.getByRole("link", { name: "Manage members" })).toHaveAttribute("href", `/en/dashboard/clubs/${fixtures.ownedClubSlug}/members`);
    await expect(page.getByRole("link", { name: "Edit club" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Report club" })).toHaveCount(0);
  });
});

test.describe("SC-37 · crear y editar", () => {
  test("elegir privado fija la entrada por solicitud y crear abre el club", async ({ page }) => {
    await signIn(page);
    await page.goto("/en/dashboard/clubs/new");

    await page.getByLabel("Name", { exact: true }).fill("Nuevo Club");
    await page.getByRole("radio", { name: "Private: only members see them" }).click();
    await expect(page.getByRole("radio", { name: "Open: anyone joins straight away" })).toBeDisabled();
    await expect(page.getByRole("radio", { name: "By request: an admin approves each one" })).toBeChecked();
    await page.getByRole("button", { name: "Create club" }).click();

    await expect(page).toHaveURL(new RegExp(`/en/clubs/${fixtures.newClubSlug}$`));
    await expect(page.getByRole("heading", { level: 1, name: "Nuevo Club" })).toBeVisible();
  });

  test("un nombre ocupado marca el campo", async ({ page }) => {
    await signIn(page);
    await page.goto("/en/dashboard/clubs/new");

    await page.getByLabel("Name", { exact: true }).fill(fixtures.takenClubName);
    await page.getByRole("button", { name: "Create club" }).click();

    await expect(page.getByLabel("Name", { exact: true })).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByText("There's already a club with that name.")).toBeVisible();
  });

  test("el propietario edita el club y puede borrarlo", async ({ page }) => {
    await signIn(page);
    await page.goto(`/en/dashboard/clubs/${fixtures.ownedClubSlug}/edit`);

    await expect(page.getByLabel("Name", { exact: true })).toHaveValue(fixtures.ownedClubName);
    await page.getByRole("button", { name: "Delete the club" }).click();
    const dialog = page.getByRole("alertdialog", { name: `Delete ${fixtures.ownedClubName}?` });
    await expect(dialog.getByRole("button", { name: "Delete the club" })).toBeDisabled();
    await dialog.getByLabel(`Type “${fixtures.ownedClubName}” to confirm`).fill(fixtures.ownedClubName);
    await dialog.getByRole("button", { name: "Delete the club" }).click();

    await expect(page).toHaveURL(/\/en\/dashboard\/clubs$/);
  });

  test("editar un club ajeno es un 404", async ({ page }) => {
    await signIn(page);
    await page.goto(`/en/dashboard/clubs/${fixtures.clubSlug}/edit`);

    await expect(page.getByRole("heading", { name: "This page doesn't exist" })).toBeVisible();
  });
});

test.describe("SC-38 y SC-39 · miembros y mis clubes", () => {
  test("la gestion de miembros tiene sus tres secciones", async ({ page }) => {
    await signIn(page);
    await page.goto(`/en/dashboard/clubs/${fixtures.ownedClubSlug}/members`);

    await expect(page.getByRole("heading", { name: "Members", exact: true })).toBeVisible();
    await expect(page.getByText("There are no pending requests.")).toBeVisible();
    await expect(page.getByLabel("Search climbers by name")).toBeVisible();
  });

  test("mis clubes lista los propios y deja aceptar una invitacion", async ({ page }) => {
    await signIn(page);
    await page.goto("/en/dashboard/clubs");

    await expect(page.getByRole("link", { name: fixtures.ownedClubName })).toBeVisible();
    await page.getByRole("button", { name: `Accept the invitation from ${fixtures.invitedClubName}` }).click();

    await expect(page.getByText(`You've joined ${fixtures.invitedClubName}.`)).toBeAttached();
  });
});
