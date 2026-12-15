import { expect, test, type Page } from "@playwright/test";

/** Espera a que React hidrate: antes de eso los atajos y botones aún no tienen manejadores. */
async function open(page: Page, path: string) {
  await page.goto(path, { waitUntil: "networkidle" });
}

// Humo de las superficies públicas. Requiere web + API levantadas (ver docs/testing/strategy.md).

test("la landing tiene un único CTA primario y se publica solo en español", async ({ page }) => {
  // Traducción en pausa (NEXT_PUBLIC_I18N_ENABLED sin definir): sin selector de idioma y /en redirige a /es.
  await open(page, "/es");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.getByRole("link", { name: /Ver proyectos/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Idioma|Language/ })).toHaveCount(0);
  await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
  await page.goto("/en/projects");
  await expect(page).toHaveURL(/\/es\/projects$/);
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

test("en móvil el menú se cierra al ir a una sección de la misma página", async ({ page, isMobile }) => {
  test.skip(!isMobile, "menú hamburguesa");
  await open(page, "/es");
  const toggle = page.locator('button[aria-controls="mobile-nav"]');
  for (const [name, id] of [["Sobre mí", "about"], ["Proyectos", "projects"]] as const) {
    await toggle.click();
    await page.locator("#mobile-nav").getByRole("link", { name: new RegExp(name) }).click();
    await expect(page.locator("#mobile-nav")).toHaveCount(0);
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    await expect(page.locator(`#${id}`)).toBeInViewport();
  }
  // Escape también cierra el menú
  await toggle.click();
  await page.keyboard.press("Escape");
  await expect(page.locator("#mobile-nav")).toHaveCount(0);
});

test("identidad, Sobre mí, 404 de marca y vista previa al compartir", async ({ page, request }) => {
  await page.goto("/es");
  // Hay un único h1 y el JSON-LD de Person describe al autor
  await expect(page.locator("h1")).toHaveCount(1);
  const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
  expect(JSON.parse(ld ?? "{}")["@type"]).toBe("Person");
  // La imagen OG existe y es una PNG
  const og = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(og).toBeTruthy();
  const img = await request.get(new URL(og!).pathname + new URL(og!).search);
  expect(img.headers()["content-type"]).toBe("image/png");
  // Ninguna sección pública muestra estados vacíos
  await expect(page.getByText(/aún no hay|todavía no/i)).toHaveCount(0);

  // /projects tiene su propio h1
  await page.goto("/es/projects");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  // Ruta desconocida: 404 con la marca (header + footer) y noindex
  await page.goto("/es/esto-no-existe");
  await expect(page.getByRole("heading", { level: 1, name: /no existe/i })).toBeVisible();
  await expect(page.locator("footer")).toBeVisible();
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).not.toHaveCount(0);
});
