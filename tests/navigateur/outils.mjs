// Le vrai site dans un vrai navigateur, sur une base d'essai en mémoire. Rien ne touche la production.
import { spawn } from "node:child_process";
import { chromium } from "playwright";

const PORT = process.env.PORT_ESSAI ?? "3310";
export const URL_SITE = process.env.URL_ESSAI ?? `http://localhost:${PORT}`;
export const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
export const ADMIN = uuid(1),
  BABA = uuid(2),
  COUMBA = uuid(3),
  AISSATOU = uuid(10);

/** Démarre le site d'essai, sauf si URL_ESSAI en désigne un déjà lancé. */
export async function start(pages = ["/"]) {
  let server;
  if (!process.env.URL_ESSAI) {
    server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--port", PORT], {
      stdio: "ignore",
      env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: " ", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: " ", NEXT_TELEMETRY_DISABLED: "1" },
    });
  }
  for (let i = 0; ; i++) {
    try {
      if ((await fetch(URL_SITE)).ok) break;
    } catch {
      // pas encore prêt
    }
    if (i > 90) throw new Error("Le site d'essai ne démarre pas");
    await new Promise((r) => setTimeout(r, 1000));
  }
  // Chaque page se construit à la première visite : on le fait avant de chronométrer quoi que ce soit.
  for (const p of pages) await fetch(URL_SITE + p);
  const browser = await chromium.launch();
  return { browser, stop: async () => (await browser.close(), server?.kill()) };
}

/** Une personne (null : visiteur) sur un téléphone, sauf autre taille. */
export async function visit(browser, user, { width = 390, height = 844, theme = "light", ...rest } = {}) {
  const c = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce", locale: "fr-FR", ...rest });
  await c.addInitScript(
    ([u, t]) => {
      if (u) localStorage.setItem("esp-market:local-user", u);
      localStorage.setItem("esp-market:theme", t);
      localStorage.setItem("esp-market:calme", "1");
      // La pastille « N » de Next n'existe qu'en développement, et elle recouvre les boutons du bas.
      addEventListener("DOMContentLoaded", () => document.head.append(Object.assign(document.createElement("style"), { textContent: "nextjs-portal{display:none}" })));
    },
    [user, theme],
  );
  const page = await c.newPage();
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && /hydrat|did not match|unique "key"/i.test(m.text()) && page.errors.push(m.text().slice(0, 300)));
  page.setDefaultTimeout(15000);
  page.go = async (path) => {
    await page.goto(URL_SITE + path);
    // Le catalogue et le compte sont chargés.
    await page.waitForFunction(() => !!document.querySelector("main")?.innerText.trim());
    await page.waitForLoadState("networkidle");
  };
  return page;
}

/** Ce que le navigateur demande vraiment à la base. */
export const calls = (page, fn) => {
  const seen = [];
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().includes("/api/local") && r.postData()?.includes(`"fn":"${fn}"`)) seen.push(JSON.parse(r.postData()).args);
  });
  return seen;
};

/** Appelle la base comme le ferait le navigateur de cette personne. */
export async function rpc(user, fn, args = {}) {
  const r = await fetch(`${URL_SITE}/api/local`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ user, fn, args }) });
  const { data, error } = await r.json();
  if (error) throw new Error(error.message);
  return data;
}
