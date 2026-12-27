// Chaque page, à neuf largeurs, de jour et de nuit : rien ne dépasse, et axe ne trouve rien de grave.
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { ADMIN, AISSATOU, BABA, start, uuid, visit } from "./outils.mjs";

const AXE = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const SIZES = [
  [320, 640],
  [360, 780],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1280, 800],
  [1440, 900],
  [1920, 1080],
  [844, 390],
];
const PAGES = [
  [
    null,
    [
      "/",
      "/recherche",
      "/recherche?q=jus&dispo=1",
      "/recherche?cat=boissons&max=5",
      `/p/${uuid(300)}`,
      "/v/madd-and-co",
      "/aide",
      "/regles",
      "/conditions",
      "/confidentialite",
      "/mentions-legales",
      "/credits",
      "/avis",
      "/connexion",
    ],
  ],
  [BABA, ["/commandes", "/compte", "/suivis", "/messages"]],
  [AISSATOU, ["/vendeur", "/vendeur/boutique", "/vendeur/produit/nouveau", `/vendeur/produit/${uuid(300)}`, "/vendeur/chiffres", "/vendeur/avis", "/vendeur/affiche"]],
  [ADMIN, ["/admin"]],
];
let site;
before(async () => (site = await start(PAGES.flatMap((x) => x[1]))));
after(() => site?.stop());

/** Ce qui sort de l'écran, ou de son propre cadre. Les rangées qui défilent exprès sont permises. */
const outside = () => {
  const out = [];
  const clipped = (e, top) => {
    for (let x = e.parentElement; x && x !== top; x = x.parentElement) if (getComputedStyle(x).overflowX !== "visible") return true;
    return false;
  };
  const show = (e) => `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).slice(0, 60)} « ${(e.textContent ?? "").trim().slice(0, 30)} »`;
  const w = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > w) out.push(`la page défile de côté : ${document.documentElement.scrollWidth} > ${w}`);
  for (const e of document.querySelectorAll("header *, main *, footer *")) {
    const r = e.getBoundingClientRect();
    if (r.width && r.right > w + 1 && !e.closest("[aria-hidden=true]") && !clipped(e, null) && getComputedStyle(e).position !== "fixed") out.push(`hors écran : ${show(e)}`);
  }
  for (const box of document.querySelectorAll(".panel, form, fieldset, dialog[open], .btn")) {
    const b = box.getBoundingClientRect();
    if (!b.width) continue;
    for (const e of box.querySelectorAll("*")) {
      const r = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      if (r.width > 1 && (r.right > b.right + 1.5 || r.left < b.left - 1.5) && s.position !== "absolute" && !e.closest("svg, .sr-only") && !clipped(e, box.parentElement))
        out.push(`sort de ${show(box)} : ${show(e)}`);
    }
  }
  return [...new Set(out)].slice(0, 6);
};

describe("toutes les pages", { concurrency: 2 }, () => {
  for (const theme of ["light", "dark"])
    test(`UI-01, UI-02, A11Y-01 : toutes les pages, thème ${theme}`, async () => {
      const bad = [];
      await Promise.all(
        PAGES.map(async ([user, paths]) => {
          const page = await visit(site.browser, user, { theme });
          for (const path of paths) {
            await page.go(path);
            for (const [width, height] of SIZES) {
              await page.setViewportSize({ width, height });
              await page.waitForTimeout(40);
              for (const x of await page.evaluate(outside)) bad.push(`${path} ${width} px : ${x}`);
              if (width !== 390 && width !== 1280) continue;
              await page.evaluate(AXE);
              const r = await page.evaluate(() => axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"], resultTypes: ["violations"] }));
              for (const v of r.violations) {
                // Le mot « market » du logo : un logotype est exempté du contraste (WCAG 1.4.3), et on ne le recolore pas.
                if (v.id === "color-contrast") v.nodes = v.nodes.filter((n) => !/>market<\/span>$/.test(n.html));
                if (v.nodes.length && ["critical", "serious"].includes(v.impact))
                  bad.push(`${path} ${width} px axe ${v.id} ×${v.nodes.length} : ${v.nodes[0].html.slice(0, 160)} ${(v.nodes[0].any[0]?.message ?? "").slice(0, 120)}`);
              }
            }
            await page.setViewportSize({ width: 390, height: 844 });
          }
          for (const e of page.errors) bad.push(`erreur : ${e}`);
          await page.context().close();
        }),
      );
      assert.deepEqual(bad, []);
    });
});

test("UI-04 : un nom de boutique très long reste dans le panneau des filtres", async () => {
  const page = await visit(site.browser, null, { width: 1280, height: 900 });
  await page.route("**/api/local", async (r) => {
    const x = await r.fetch();
    await r.fulfill({ response: x, body: (await x.text()).replaceAll("Madd & Co", "La Grande Boutique des Étudiants de l'École Supérieure Polytechnique") });
  });
  for (const width of [320, 390, 1024, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.go("/recherche");
    if (width < 1024) await page.getByRole("button", { name: /Filtrer/ }).click();
    await page
      .getByRole("button", { name: /La Grande Boutique/ })
      .first()
      .waitFor();
    assert.deepEqual(await page.evaluate(outside), [], `${width} px`);
  }
  await page.context().close();
});

test("UI-10 : texte à 200 %, rien ne disparaît sur le côté", async () => {
  const page = await visit(site.browser, null, { width: 1280, height: 800 });
  for (const path of ["/", "/recherche", `/p/${uuid(300)}`]) {
    await page.go(path);
    await page.addStyleTag({ content: "html{font-size:200%}" });
    await page.waitForTimeout(100);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), path);
  }
  await page.context().close();
});
