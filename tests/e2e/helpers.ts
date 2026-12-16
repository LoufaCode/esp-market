import { expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { service } from "../support/supa";

const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";

export const newEmail = (tag: string) => `${tag}-${randomUUID().slice(0, 8)}@test.local`;

/** Récupère le code à 6 chiffres reçu dans la boîte de test locale (Mailpit). */
async function readCode(email: string): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`);
    const list = (await res.json()) as { messages: { ID: string }[] };
    if (list.messages?.length) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${list.messages[0].ID}`)).json()) as { Text: string };
      const m = /\b(\d{6})\b/.exec(msg.Text);
      if (m) return m[1];
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Aucun code reçu pour ${email}`);
}

/** Connexion réelle par e-mail + code, comme un étudiant. */
export async function login(page: Page, email: string, next = "/vendeur") {
  await page.goto(`/connexion?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Ton adresse e-mail").fill(email);
  await page.getByRole("button", { name: "Recevoir mon code" }).click();
  await expect(page.getByLabel("Code à 6 chiffres")).toBeVisible();
  await page.getByLabel("Code à 6 chiffres").fill(await readCode(email));
  await page.getByRole("button", { name: "Me connecter" }).click();
  const target = new URL(next, "http://x").pathname;
  await page.waitForURL((u) => u.pathname === target);
}

export async function userId(email: string): Promise<string> {
  const { data } = await service().from("profiles").select("id").eq("email", email).single();
  return data!.id as string;
}

export async function promoteAdmin(email: string) {
  await service().from("profiles").update({ role: "admin" }).eq("email", email);
}
