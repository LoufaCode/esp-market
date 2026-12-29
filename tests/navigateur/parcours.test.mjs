// Les parcours qui comptent, du premier clic à la remise : npm run test:navigateur
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { ADMIN, AISSATOU, BABA, COUMBA, URL_SITE, calls, rpc, start, uuid, visit } from "./outils.mjs";

let site, crepe, sizes;
before(async () => {
  site = await start(["/", "/recherche", `/p/${uuid(300)}`, "/commandes", "/vendeur", "/connexion", "/admin"]);
  const photo = `${AISSATOU}/11111111-1111-4111-8111-111111111111.webp`;
  await fetch(`${process.env.URL_ESSAI ?? "http://localhost:3310"}/api/local?photo=${encodeURIComponent(photo)}`, { method: "POST", headers: { "content-type": "image/webp" }, body: "x" });
  const add = (p) => rpc(AISSATOU, "save_product", { p: { category: "manger", images: [photo], available: true, description: "", ...p } });
  crepe = await add({ name: "Crêpe nature", price: 500 });
  await add({ name: "Crêpe garnie", price: 300, priceFrom: true, stock: 5 });
  await add({ name: "Crème de mil", price: 1000 });
  sizes = await add({ name: "Bracelet au choix", price: 700, category: "mode", options: ["Rouge", "Bleu"] });
  // Sans « J'apporte » : le total ne contient aucun frais.
  await rpc(AISSATOU, "save_shop", { p: { ...(await rpc(AISSATOU, "my_state")).shop, fullName: "Aïssatou Diop", delivery: null } });
});
after(() => site?.stop());

const names = (page) => page.locator("main a[href^='/p/']").evaluateAll((x) => x.map((e) => e.innerText.trim().split("\n")[0]).filter(Boolean));

test("CAT-01 : « crepes » et « crêpes » donnent les crêpes sans la crème, « crème » l'inverse", async () => {
  const page = await visit(site.browser, null);
  for (const q of ["crepes", "crêpes"]) {
    await page.go(`/recherche?q=${encodeURIComponent(q)}`);
    const found = await page.locator("h1").innerText();
    assert.match(found, /2 résultats/, q);
  }
  await page.go("/recherche?q=cr%C3%A8me");
  assert.deepEqual((await names(page)).slice(0, 1), ["Crème de mil"]);
  // Le Thiakry « crémeux » est le seul autre résultat ; les crêpes restent dans « À voir aussi ».
  assert.match(await page.locator("h1").innerText(), /2 résultats/);
  await page.context().close();
});

test("CAT-02 : prix égal au maximum compris, minimum trop haut expliqué sans rien inverser", async () => {
  const page = await visit(site.browser, null, { width: 1280, height: 900 });
  await page.go("/recherche");
  const box = page.getByRole("complementary", { name: "Filtres" });
  await box.getByRole("button", { name: "500 max", exact: true }).click();
  await page.waitForURL(/max=500/);
  assert.ok((await names(page)).includes("Crêpe nature"), "500 F est compris dans « 500 max »");
  await box.getByLabel("Minimum").fill("5000");
  await box.getByLabel("Maximum").fill("1000");
  await box.getByRole("button", { name: "Appliquer le prix" }).click();
  await box.getByText("Le minimum est plus haut que le maximum.").waitFor();
  assert.equal(await box.getByLabel("Minimum").inputValue(), "5000");
  assert.match(page.url(), /max=500$/, "l'adresse ne change pas");
  await box.getByLabel("Minimum").fill("500");
  await box.getByLabel("Maximum").fill("500");
  await box.getByRole("button", { name: "Appliquer le prix" }).click();
  await page.waitForURL(/min=500/);
  assert.ok((await names(page)).includes("Crêpe nature"));
  await page.context().close();
});

test("CAT-03 et CAT-05 : adresse bricolée ignorée, rayon sans résultat récupérable, tri partageable", async () => {
  const page = await visit(site.browser, null);
  await page.go("/recherche?cat=nimporte&tri=constructor&min=abc");
  assert.match(await page.locator("h1").innerText(), /Tout le catalogue/);
  await page.go("/recherche?cat=tech&max=5");
  await page.getByRole("button", { name: "Enlever les filtres" }).click();
  await page.waitForURL(/recherche$/);
  await page.getByLabel("Trier par").selectOption("prix");
  await page.waitForURL(/tri=prix/);
  await page.reload();
  assert.equal(await page.getByLabel("Trier par").inputValue(), "prix");
  const links = await page.locator("main a[href^='/p/']").evaluateAll((x) => x.map((e) => e.href));
  assert.equal(new Set(links).size, links.length, "aucun doublon");
  assert.deepEqual(page.errors, []);
  await page.context().close();
});

test("UI-06 : la recherche au clavier, flèches, Échap et Entrée", async () => {
  const page = await visit(site.browser, null, { width: 1280, height: 900 });
  await page.go("/");
  const input = page.getByLabel("Chercher un produit ou une boutique");
  await input.click();
  await input.pressSequentially("crepe");
  const list = page.getByRole("group", { name: "Propositions" });
  await list.waitFor();
  await page.keyboard.press("ArrowDown");
  assert.ok(await list.evaluate((x) => x.contains(document.activeElement)));
  await page.keyboard.press("Escape");
  await list.waitFor({ state: "detached" });
  assert.ok(await input.evaluate((x) => x === document.activeElement), "le focus revient dans la barre");
  await page.keyboard.press("Enter");
  await page.waitForURL(/q=crepe/);
  await page.getByLabel("Effacer").click();
  assert.equal(await input.inputValue(), "");
  await page.context().close();
});

test("UI-07 : le tiroir des filtres garde le focus, se ferme avec Échap et le rend au bouton", async () => {
  const page = await visit(site.browser, null, { width: 360, height: 740 });
  await page.go("/recherche");
  const open = page.getByRole("button", { name: /Filtrer/ });
  await open.click();
  const box = page.getByRole("dialog", { name: "Filtrer" });
  await box.waitFor();
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    assert.ok(await box.evaluate((x) => x.contains(document.activeElement) || document.activeElement === document.body), `Tab ${i}`);
  }
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).overflow), "hidden", "la page derrière ne défile pas");
  await page.keyboard.press("Escape");
  await box.waitFor({ state: "detached" });
  assert.ok(await open.evaluate((x) => x === document.activeElement));
  await page.context().close();
});

test("ORDER-01, 03, 06 : 1 300 FCFA minimum, réseau coupé, renvoi, une seule commande", async () => {
  const page = await visit(site.browser, BABA);
  const sent = calls(page, "place_order");
  await page.go(`/p/${crepe}`);
  await page.getByRole("button", { name: "Commander" }).last().click();
  const sheet = page.getByRole("dialog", { name: "Commander" });
  await sheet.getByLabel("Plus de Crêpe nature").click();
  await sheet.getByText("Ajouter autre chose de la boutique").click();
  await sheet.getByLabel("Plus de Crêpe garnie").click();
  await sheet.getByText("1 300 FCFA minimum").waitFor();
  await sheet.getByLabel("Ton WhatsApp").fill("77 123 45 67");
  // La base reçoit la commande, mais la réponse se perd en route.
  let cut = true;
  await page.route("**/api/local", async (r) => {
    if (cut && r.request().postData()?.includes('"place_order"')) {
      cut = false;
      await r.fetch();
      return r.abort();
    }
    return r.continue();
  });
  await sheet.getByRole("button", { name: "Envoyer la commande" }).click();
  await page.getByText(/Vérifie ta connexion/).waitFor();
  assert.equal(await sheet.getByText("C'est commandé").count(), 0, "rien n'est annoncé sans réponse");
  await sheet.getByRole("button", { name: "Envoyer la commande" }).click();
  await sheet.getByText("C'est commandé").waitFor();
  assert.equal(sent.length, 2);
  assert.equal(sent[0].p_key, sent[1].p_key);
  const mine = (await rpc(BABA, "my_state")).orders.filter((o) => o.total === 1300);
  assert.equal(mine.length, 1, "deux envois, une commande");
  assert.match(decodeURIComponent(await sheet.getByRole("link", { name: /WhatsApp/ }).getAttribute("href")), /1 300 FCFA minimum/);
  await page.context().close();
});

test("ORDER-02 et 05 : le vendeur propose 1 800, le client accepte, puis préparation et remise", async () => {
  const seller = await visit(site.browser, AISSATOU);
  await seller.go("/vendeur");
  const line = seller
    .locator("li.panel", { hasText: "Crêpe garnie, prix de départ" })
    .filter({ has: seller.getByRole("button", { name: "Donner le prix final" }) })
    .last();
  await line.getByRole("button", { name: "Donner le prix final" }).click();
  await line.getByLabel("Prix final (FCFA)").fill("1800");
  await line.getByLabel(/Ce que ça comprend/).fill("Avec chocolat");
  await line.getByRole("button", { name: "Proposer" }).click();
  await seller.getByText(/Attends le oui de/).waitFor();

  const buyer = await visit(site.browser, BABA);
  await buyer.go("/commandes");
  await buyer.getByText("Un prix à confirmer").waitFor();
  await buyer.getByText("« Avec chocolat »").waitFor();
  await buyer.getByRole("button", { name: "Accepter 1 800 FCFA" }).click();
  await buyer.getByText("Acceptée, en préparation").waitFor();
  await buyer.getByText(/Au départ : 1 300 FCFA minimum/).waitFor();

  await seller.reload();
  const again = seller.locator("li.panel", { hasText: "Crêpe garnie, prix de départ" });
  await again.getByRole("button", { name: "C'est prêt" }).click();
  await again.getByRole("button", { name: "Remise et payée" }).click();
  await seller.waitForLoadState("networkidle");
  const o = (await rpc(BABA, "my_state")).orders.find((x) => x.firstTotal === 1300);
  assert.deepEqual([o.status, o.total], ["done", 1800]);
  await Promise.all([seller.context().close(), buyer.context().close()]);
});

test("ORDER-03 : sans compte, la commande attend la connexion et revient telle quelle", async () => {
  const page = await visit(site.browser, null);
  await page.go(`/p/${crepe}`);
  await page.getByRole("button", { name: "Commander" }).last().click();
  const sheet = page.getByRole("dialog", { name: "Commander" });
  await sheet.getByLabel("Plus de Crêpe nature").click();
  await sheet.getByLabel(/Une précision/).fill("Bien chaude");
  await sheet.getByRole("button", { name: "Se connecter et commander" }).click();
  await page.waitForURL(/connexion/);
  await page.getByRole("button", { name: /Coumba/ }).click();
  await sheet.waitFor();
  assert.equal(await sheet.getByLabel(/Une précision/).inputValue(), "Bien chaude");
  await sheet.getByText("1 000 FCFA", { exact: true }).last().waitFor();
  assert.equal((await rpc(COUMBA, "my_state")).orders.length, 0, "rien n'est parti tout seul");
  await page.context().close();
});

test("PRODUCT-02 : choix obligatoire, changer d'avis n'ajoute rien, photo cassée remplacée", async () => {
  const page = await visit(site.browser, BABA);
  await page.route("**/api/local?photo=*", (r) => r.abort());
  await page.go(`/p/${sizes}`);
  await page
    .getByRole("img", { name: /photo indisponible/ })
    .first()
    .waitFor();
  await page.getByRole("button", { name: "Commander" }).last().click();
  const sheet = page.getByRole("dialog", { name: "Commander" });
  assert.ok(await sheet.getByRole("button", { name: "Choisis d'abord une option" }).isDisabled());
  await sheet.getByText("Rouge", { exact: true }).click();
  await sheet.getByText("Bleu", { exact: true }).click();
  await sheet.getByText("Rouge", { exact: true }).click();
  await sheet.locator("form").getByText("700 FCFA", { exact: true }).last().waitFor();
  assert.ok(await sheet.getByRole("radio", { name: "Rouge" }).isChecked());
  await page.context().close();
});

test("TRUST-01 : aucun motif choisi d'avance, rien ne part sans motif, un seul envoi", async () => {
  const page = await visit(site.browser, COUMBA);
  const sent = calls(page, "report");
  await page.go(`/p/${crepe}`);
  await page.getByRole("button", { name: "Signaler un problème" }).click();
  const why = page.getByLabel("Motif");
  assert.equal(await why.inputValue(), "");
  await page.getByRole("button", { name: "Envoyer", exact: true }).click();
  assert.equal(sent.length, 0);
  await why.selectOption("faux");
  await page.getByRole("button", { name: "Envoyer", exact: true }).dblclick();
  await page.getByText("Merci, on regarde ça.").waitFor();
  assert.equal(sent.length, 1);
  await page.context().close();
});

test("SELL-01 : ouvrir sa boutique en six réponses, classe et département cohérents", async () => {
  const page = await visit(site.browser, COUMBA);
  await page.go("/vendeur");
  const dept = page.getByLabel("Ton département");
  assert.equal(await dept.inputValue(), "", "aucun département choisi d'avance");
  await page.getByRole("button", { name: "Ouvrir ma boutique" }).click();
  await page.getByRole("alert").filter({ hasText: "Il manque" }).waitFor();
  await page.getByLabel("Nom de la boutique").fill("Chez Coumba");
  await dept.selectOption("Gestion");
  await page.getByLabel("Ta classe").fill("DESCAF1");
  await dept.selectOption("Génie civil");
  assert.equal(await page.getByLabel("Ta classe").inputValue(), "", "le DESCAF n'existe pas en Génie civil");
  await page.getByLabel("Ta classe").fill("DIT1");
  await page.getByLabel("Ton prénom et ton nom de famille").fill("Coumba Fall");
  await page.getByLabel(/Numéro WhatsApp/).fill("77 000 07 07");
  await page.getByText("Wave", { exact: true }).click();
  await page.locator("#b-terms input").check();
  await page.getByRole("button", { name: "Ouvrir ma boutique" }).click();
  await page.getByText("Ta boutique attend sa validation").waitFor();
  const shop = (await rpc(COUMBA, "my_state")).shop;
  assert.deepEqual([shop.firstName, shop.promo, shop.status, shop.pay], ["Coumba", "DIT1 Génie civil", "pending", ["wave"]]);
  await page.context().close();
});

test("AUTH-01 et SEC : pages privées fermées, retour seulement vers le site, admin réservé", async () => {
  const guest = await visit(site.browser, null);
  await guest.go("/commandes");
  await guest.getByText("Connecte-toi pour voir tes commandes.").waitFor();
  await guest.go("/connexion?next=https%3A%2F%2Fpirate.example%2Fvol");
  await guest.getByRole("button", { name: /Baba/ }).click();
  await guest.waitForFunction(() => location.pathname !== "/connexion");
  assert.ok(guest.url().startsWith("http://localhost"), guest.url());
  await guest.context().close();
  await assert.rejects(rpc(BABA, "admin_state"), /./);
  await assert.rejects(rpc(null, "my_state"), /permission denied/);
  const admin = await visit(site.browser, ADMIN);
  await admin.go("/admin");
  assert.deepEqual(admin.errors, []);
  await admin.context().close();
});

test("UI-03 : le bouton WhatsApp ne recouvre ni la grande photo ni le pied de page", async () => {
  const page = await visit(site.browser, null);
  await page.go("/");
  const button = page.locator(".group-wa");
  assert.equal(await button.isVisible(), false, "en haut");
  await page.locator("h2").nth(1).scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollTo(0, 1400));
  await button.waitFor({ state: "visible" });
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await button.waitFor({ state: "hidden" });
  await page.context().close();
});

test("NAV-01 : la flèche ramène à la page d'avant, ou à l'accueil quand on arrive par un lien", async () => {
  const page = await visit(site.browser, null);
  const arrow = page.getByRole("button", { name: "Retour", exact: true });
  const bottom = (b) => b.boundingBox().then((r) => r.y > 844 / 2 && r.height >= 44);
  await page.go("/");
  assert.equal(await arrow.count(), 0, "pas de flèche à l'accueil");
  await page.go("/recherche?cat=manger");
  await page.locator(`main a[href="/p/${crepe}"]`).first().click();
  await page.waitForURL(/\/p\//);
  assert.equal(await arrow.count(), 2, "un retour en haut, un sous le pouce");
  assert.ok(await bottom(arrow.last()), "le second est en bas de l'écran");
  await arrow.last().click();
  await page.waitForURL(/cat=manger/);
  await page.go("/aide");
  await arrow.click();
  await page.waitForURL(/cat=manger/);
  await page.context().close();
  const guest = await visit(site.browser, null);
  await guest.go(`/p/${crepe}`);
  await guest.getByRole("button", { name: "Retour", exact: true }).first().click();
  await guest.waitForURL((u) => u.pathname === "/");
  await guest.go(`/p/${crepe}`);
  await guest.getByRole("navigation", { name: "Fil d'Ariane" }).getByRole("link", { name: "Accueil" }).click();
  await guest.waitForURL((u) => u.pathname === "/");
  assert.deepEqual(guest.errors, []);
  await guest.context().close();
});

test("BAN-01 : le vendeur cadre sa bannière, elle s'affiche entière et le lien a son aperçu", async () => {
  const { default: sharp } = await import("sharp");
  const buffer = await sharp({ create: { width: 500, height: 900, channels: 3, background: "#0f7a45" } }).jpeg().toBuffer();
  const page = await visit(site.browser, AISSATOU);
  await page.go("/vendeur/boutique");
  await page.getByLabel("Choisir la photo de couverture").setInputFiles({ name: "haute.jpg", mimeType: "image/jpeg", buffer });
  const sheet = page.getByRole("dialog", { name: "Place ta bannière" });
  await sheet.getByRole("button", { name: "Image entière" }).click();
  await sheet.getByRole("button", { name: "Utiliser cette bannière" }).click();
  await sheet.waitFor({ state: "detached" });
  await page.getByText("Image enregistrée").first().waitFor();
  const { cover, slug } = (await rpc(AISSATOU, "my_state")).shop;
  assert.ok(cover, "la bannière est enregistrée");
  await page.go(`/v/${slug}`);
  const size = await page.locator(".cover-photo").evaluate((el) => el.decode().then(() => el.naturalWidth / el.naturalHeight));
  assert.ok(Math.abs(size - 2.5) < 0.01, "la bannière envoyée a la forme du cadre");
  const seen = await fetch(`${URL_SITE}/apercu/v/${slug}`);
  assert.equal(seen.status, 200);
  assert.match(seen.headers.get("content-type"), /jpeg/);
  assert.deepEqual(page.errors, []);
  await page.context().close();
});
