import { test } from "node:test";
import assert from "node:assert/strict";
import { callRpc, createDb } from "./local-db.mjs";
import { newOrder } from "../src/lib/whatsapp.ts";

const db = await createDb();
const rpc = (user, fn, args) => callRpc(db, user, fn, args);
const [ADMIN, SELLER, BUYER] = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()];
for (const [u, n] of [[ADMIN, "Loufa"], [SELLER, "Awa"], [BUYER, "Baba"]])
  await db.query("insert into auth.users (id, raw_user_meta_data, email) values ($1, $2, $3)", [u, JSON.stringify({ given_name: n }), `${n}@exemple.test`]);
await db.query("update public.profiles set role = 'admin' where id = $1", [ADMIN]);
const sent = async () => (await db.query("select body from net.sent where url like '%/api/whatsapp'")).rows;
const last = async () => rpc(null, "take_whatsapp", { p_ticket: (await sent()).at(-1).body.ticket });

test("whatsapp : éteint par défaut, avec l'accord du vendeur, un message par commande, plafonné", async () => {
  await rpc(SELLER, "save_shop", { p: { shopName: "Chez Awa", firstName: "Awa", fullName: "Awa Fall", promo: "DIT1", bio: "", whatsapp: "77 000 05 01", color: "#ff6b1a", terms: true } });
  const sid = (await rpc(SELLER, "my_state")).shop.id;
  const pid = await rpc(SELLER, "save_product", { p: { name: "Fataya", price: 100, category: "manger", images: [`${SELLER}/${crypto.randomUUID()}.webp`], available: true } });
  await rpc(ADMIN, "admin_shop", { p_shop: sid, p_status: "active" });
  const order = async () => {
    await db.query("update public.orders set created_at = created_at - interval '1 day', status = 'done'");
    return rpc(BUYER, "place_order", { p_shop: sid, p_items: [{ id: pid, qty: 3 }], p_name: "Baba Sarr", p_phone: "77 123 45 67" });
  };

  assert.equal(await rpc(SELLER, "my_whatsapp"), null, "bot éteint : l'interrupteur est caché");
  await rpc(SELLER, "set_whatsapp", { p_on: true });
  await order();
  assert.equal((await sent()).length, 0, "bot éteint : rien ne part");

  await db.query("insert into private.config values ('whatsapp_url', 'https://exemple.test/api/whatsapp')");
  await rpc(SELLER, "set_whatsapp", { p_on: false });
  assert.equal(await rpc(SELLER, "my_whatsapp"), false);
  await order();
  assert.equal((await sent()).length, 0, "sans l'accord du vendeur, rien ne part");

  await rpc(SELLER, "set_whatsapp", { p_on: true });
  const { code } = await order();
  assert.equal((await sent()).length, 1);
  const job = await last();
  assert.deepEqual(job, { to: "221770000501", name: "Awa", code, total: 300, items: [{ name: "Fataya", qty: 3 }] });
  assert.equal(await last(), null, "un ticket ne sert qu'une fois");

  await order();
  await rpc(SELLER, "set_whatsapp", { p_on: false });
  assert.equal(await last(), null, "accord retiré juste avant l'envoi");
  await rpc(SELLER, "set_whatsapp", { p_on: true });

  await db.query("insert into private.config values ('whatsapp_max', '2')");
  await order();
  assert.equal((await sent()).length, 2, "plafond du mois atteint : la commande passe, sans message");

  await assert.rejects(rpc(BUYER, "set_whatsapp", { p_on: true }));
  await assert.rejects(rpc(null, "my_whatsapp"));
});

test("whatsapp : quatre variables sans retour à la ligne", () => {
  const m = newOrder({ to: "221770000501", name: "Awa", code: "A1B2C3", total: 1250000, items: [{ name: "Jus\n\n   de    madd", qty: 2 }, { name: "x".repeat(400), qty: 1 }] }, "https://x.test/i.jpg");
  assert.equal(m.template.components[0].parameters[0].image.link, "https://x.test/i.jpg");
  const [name, items, total, code] = m.template.components[1].parameters.map((p) => p.text);
  assert.deepEqual([name, code], ["Awa", "A1B2C3"]);
  assert.ok(items.startsWith("2 × Jus de madd, 1 × x") && items.length === 300 && !/\n/.test(items));
  assert.equal(total, "1 250 000");
  assert.ok(newOrder({ to: "1", name: " ", code: "A", total: 5, items: [] }, "x").template.components[1].parameters.every((p) => p.text.length > 0));
});
