import { expect, test, type Page } from "@playwright/test";

/** Espera a que React hidrate: antes de eso los atajos y botones aún no tienen manejadores. */
async function open(page: Page, path: string) {
  await page.goto(path, { waitUntil: "networkidle" });
}

// Humo de las superficies públicas. Requiere web + API levantadas (ver docs/testing/strategy.md).

test("la landing tiene un único CTA primario y cambia de idioma", async ({ page }) => {
  await open(page, "/es");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.getByRole("link", { name: /Ver proyectos/ })).toBeVisible();
  await page.goto("/en");
  await expect(page.getByRole("link", { name: /See projects/ })).toBeVisible();
  await expect(page.locator('link[rel="alternate"][hreflang="es"]')).toHaveCount(1);
});

test("⌘K abre la paleta y ofrece preguntar a la IA", async ({ page, isMobile }) => {
  test.skip(isMobile, "atajo de teclado de escritorio");
  await open(page, "/es");
  await page.keyboard.press("ControlOrMeta+k");
  const input = page.getByPlaceholder(/Busca/);
  await expect(input).toBeVisible();
  await input.fill("kubernetes cuántico");
  await expect(page.getByText(/Preguntar a la IA/)).toBeVisible();
});

test("el modo terminal responde a comandos", async ({ page, isMobile }) => {
  test.skip(isMobile, "requiere teclado físico");
  await open(page, "/es");
  await page.locator("body").press("`");
  const prompt = page.getByRole("textbox", { name: /terminal/i });
  await prompt.fill("whoami");
  await prompt.press("Enter");
  await expect(page.getByText(/backend/i).first()).toBeVisible();
});

test("en móvil el menú hamburguesa navega al blog", async ({ page, isMobile }) => {
  test.skip(!isMobile, "solo móvil");
  await open(page, "/es");
  await page.getByRole("button", { name: "Abrir menú" }).click();
  await page.locator("#mobile-nav").getByRole("link", { name: /Blog/ }).click();
  await expect(page).toHaveURL(/\/es\/blog/);
});

test("SEO: sitemap, robots y RSS responden", async ({ request }) => {
  for (const path of ["/sitemap.xml", "/robots.txt", "/es/blog/rss.xml"]) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
  }
});

test("el panel exige autenticación", async ({ page }) => {
  await open(page, "/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
});
