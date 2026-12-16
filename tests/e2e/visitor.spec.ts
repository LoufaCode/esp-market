import { expect, test } from "@playwright/test";

test.describe("visiteur sans compte", () => {
  test("accueil : disponible maintenant, sans chiffres inventés", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Disponible maintenant/i }).first()).toBeVisible();
    await expect(page.getByText(/version de démonstration/i).first()).toBeVisible();
    // Aucune mention de « commandes » ni de ventes confirmées.
    await expect(page.locator("body")).not.toContainText(/commandes? (passées|confirmées)/i);
  });

  test("accueil lisible sans JavaScript (AN-016)", async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Disponible maintenant/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Jus de bissap/i }).first()).toBeVisible();
    await ctx.close();
  });

  test("recherche tolérante : « bouye » trouve le jus de bouye", async ({ page }) => {
    await page.goto("/recherche?q=bouye");
    await expect(page.getByRole("link", { name: /Jus de bouye/i }).first()).toBeVisible();
  });

  test("recherche avec faute de frappe et pluriel", async ({ page }) => {
    await page.goto("/recherche?q=fatayas");
    await expect(page.getByRole("link", { name: /Fataya/i }).first()).toBeVisible();
    await page.goto("/recherche?q=chargeurr");
    await expect(page.getByRole("link", { name: /Chargeur/i }).first()).toBeVisible();
  });

  test("catégorie inconnue : signalée, tous les produits affichés (AN-029)", async ({ page }) => {
    await page.goto("/recherche?cat=xyz");
    await expect(page.getByText("Cette catégorie n'existe pas")).toBeVisible();
    await expect(page.locator('a[href^="/p/"]').first()).toBeVisible();
  });

  test("hors connexion : une page déjà vue reste consultable (AN-025)", async ({ page, context }) => {
    await page.goto("/p/00000000-0000-4000-9000-000000000003");
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    // Seconde visite : la page est servie par le réseau et enregistrée par le service worker.
    await page.reload({ waitUntil: "networkidle" });
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole("heading", { name: /Jus de bissap/i })).toBeVisible();
    // Une page jamais vue affiche la page « Pas de connexion ».
    await page.goto("/v/print-express").catch(() => {});
    await expect(page.getByRole("heading", { name: /Pas de connexion/i })).toBeVisible();
    await context.setOffline(false);
  });

  test("fiche produit : contact WhatsApp et conseils de sécurité", async ({ page }) => {
    // Produit de démo sans heure limite : toujours « disponible ».
    await page.goto("/p/00000000-0000-4000-9000-000000000003");
    const wa = page.locator('a[href^="https://wa.me/"]').filter({ visible: true }).first();
    await expect(wa).toBeVisible();
    expect(await wa.getAttribute("href")).toMatch(/^https:\/\/wa\.me\/\d{8,15}\?text=/);
    await expect(page.getByText(/main propre|en main propre/i).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Signaler/i }).first()).toBeVisible();
  });

  test("lien de partage : aperçu WhatsApp complet dans le <head> (AN-014)", async ({ request }) => {
    const res = await request.get("/p/00000000-0000-4000-9000-000000000003", { headers: { "user-agent": "WhatsApp/2.23.20.0 A" } });
    const head = (await res.text()).split("</head>")[0];
    expect(head).toMatch(/<meta property="og:title" content="Jus de bissap[^"]*"/);
    expect(head).toMatch(/<meta property="og:image" content="[^"]+"/);
    expect(head).toMatch(/<meta name="description" content="[^"]+"/);
  });

  test("produit inexistant : page introuvable, non indexée", async ({ page }) => {
    await page.goto("/p/00000000-0000-4000-9000-999999999999");
    await expect(page.getByRole("heading", { name: /rien trouvé/i })).toBeVisible();
    expect(await page.locator('meta[name="robots"]').first().getAttribute("content")).toContain("noindex");
  });

  test("pages privées : vendeur demande une connexion, admin n'existe pas", async ({ page }) => {
    await page.goto("/vendeur/produit/nouveau");
    await expect(page).toHaveURL(/\/connexion\?next=/);
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: /rien trouvé/i })).toBeVisible();
    await page.goto("/compte");
    await expect(page).toHaveURL(/\/connexion/);
  });

  test("en-têtes de sécurité (AN-019)", async ({ request }) => {
    const res = await request.get("/");
    const h = res.headers();
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["x-powered-by"]).toBeUndefined();
  });

  test("robots.txt protège les pages privées (AN-024)", async ({ request }) => {
    const txt = await (await request.get("/robots.txt")).text();
    for (const p of ["/vendeur", "/admin", "/compte"]) expect(txt).toContain(`Disallow: ${p}`);
  });

  test("l'API de suivi refuse les appels d'un autre site", async ({ request }) => {
    const res = await request.post("/api/events", {
      headers: { origin: "https://evil.example", "content-type": "application/json" },
      data: { product: "00000000-0000-4000-9000-000000000001", kind: "contact" },
    });
    expect(res.status()).toBe(403);
  });
});
