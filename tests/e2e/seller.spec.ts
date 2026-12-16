import path from "node:path";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { login, newEmail, promoteAdmin } from "./helpers";

test.describe.configure({ mode: "serial" });

const stamp = Date.now().toString().slice(-5);
const shopName = `Thiakry ${stamp}`;
const productName = `Thiakry maison ${stamp}`;

/** Une session par personne (le code e-mail ne peut être redemandé qu'après 30 s : c'est voulu). */
const sessions = new Map<string, BrowserContext>();
async function as(browser: Browser, who: string, next = "/"): Promise<Page> {
  let ctx = sessions.get(who);
  if (!ctx) {
    ctx = await browser.newContext({ ...test.info().project.use, baseURL: "http://localhost:3000" });
    const page = await ctx.newPage();
    await login(page, newEmail(who), next);
    sessions.set(who, ctx);
    return page;
  }
  const page = await ctx.newPage();
  await page.goto(next);
  return page;
}

test.afterAll(async () => {
  for (const c of sessions.values()) await c.close();
});

test("un étudiant se connecte par code et ouvre sa boutique (en attente)", async ({ browser }) => {
  const page = await as(browser, "vendeur", "/vendeur");
  await page.getByLabel("Nom de la boutique").fill(shopName);
  await page.getByLabel("Prénom", { exact: true }).fill("Awa");
  await page.getByLabel("Numéro WhatsApp", { exact: true }).fill("77 123 45 67");
  // Sans consentement : refusé avec un message.
  await page.getByRole("button", { name: "Ouvrir ma boutique" }).click();
  await expect(page.locator("#consent-error")).toBeVisible();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Ouvrir ma boutique" }).click();
  await expect(page.getByText("Boutique en attente de validation")).toBeVisible();
});

test("le vendeur publie un produit avec photo ; un prix aberrant est refusé", async ({ browser }) => {
  const page = await as(browser, "vendeur", "/vendeur/produit/nouveau");
  await page.locator('input[type="file"]').first().setInputFiles(path.join(process.cwd(), "public/demo/thiakry.webp"));
  await page.getByLabel("Nom", { exact: true }).fill(productName);
  await page.getByRole("radio", { name: "Manger" }).check();
  await page.getByLabel("Prix (FCFA)").fill("2");
  await page.getByRole("button", { name: "Mettre en vente" }).click();
  await expect(page.getByText(/au moins 5 FCFA/)).toBeVisible();
  await page.getByLabel("Prix (FCFA)").fill("300");
  await page.getByRole("button", { name: "Mettre en vente" }).click();
  await page.waitForURL("**/vendeur");
  await expect(page.getByText(productName).first()).toBeVisible();
});

test("une boutique en attente n'apparaît pas au public", async ({ page }) => {
  await page.goto(`/recherche?q=${encodeURIComponent(productName)}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(productName) })).toHaveCount(0);
});

test("un vendeur n'accède pas à l'administration", async ({ browser }) => {
  const page = await as(browser, "vendeur", "/admin");
  await expect(page.getByRole("heading", { name: /rien trouvé/i })).toBeVisible();
});

test("l'administration valide la boutique ; le produit devient public", async ({ browser }) => {
  const adminEmail = newEmail("admin");
  const ctx = await browser.newContext({ ...test.info().project.use, baseURL: "http://localhost:3000" });
  const page = await ctx.newPage();
  await login(page, adminEmail, "/compte");
  await promoteAdmin(adminEmail);
  sessions.set("admin", ctx);
  await page.goto("/admin/boutiques?filtre=pending");
  const row = page.locator("li, tr, article").filter({ hasText: shopName }).first();
  await row.getByRole("button", { name: "Valider" }).click();
  await expect(row.getByRole("button", { name: "Valider" })).toHaveCount(0);
  await page.goto(`/recherche?q=${encodeURIComponent(productName)}`);
  await expect(page.getByRole("link", { name: new RegExp(productName) }).first()).toBeVisible();
  // Le catalogue de l'accueil est en cache : la validation doit l'expirer aussitôt.
  const visitor = await browser.newPage();
  await visitor.goto("/");
  await expect(visitor.getByRole("link", { name: new RegExp(productName) }).first()).toBeVisible();
  await visitor.close();
});

test("toutes les pages d'administration se chargent sans erreur", async ({ browser }) => {
  const page = await as(browser, "admin", "/admin");
  for (const url of ["/admin", "/admin/signalements", "/admin/boutiques", "/admin/comptes", "/admin/annonces", "/admin/demandes", "/admin/journal", "/admin/parametres"]) {
    await page.goto(url);
    await expect(page.getByRole("heading", { level: 1 }).first(), url).toBeVisible();
    await expect(page.getByText(/pas pu se charger|Impossible de charger/i), url).toHaveCount(0);
  }
});

test("un acheteur signale l'annonce ; l'admin la voit dans les signalements", async ({ browser }) => {
  const page = await as(browser, "acheteur", `/recherche?q=${encodeURIComponent(productName)}`);
  await page.goto(`/recherche?q=${encodeURIComponent(productName)}`);
  await page.getByRole("link", { name: new RegExp(productName) }).first().click();
  await page.getByRole("button", { name: /Signaler/ }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/Arnaque/).check();
  await dialog.getByRole("button", { name: /Envoyer/ }).click();
  await expect(page.getByText(/Merci/i).first()).toBeVisible();

  const admin = await as(browser, "admin", "/admin/signalements");
  await expect(admin.getByText(productName).first()).toBeVisible();
});

test("déconnexion", async ({ browser }) => {
  const page = await as(browser, "vendeur", "/compte");
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await page.waitForURL((u) => u.pathname !== "/compte");
  await page.goto("/compte");
  await expect(page).toHaveURL(/\/connexion/);
});
