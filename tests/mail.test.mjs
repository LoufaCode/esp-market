import { test } from "node:test";
import assert from "node:assert/strict";
import { callRpc, createDb } from "./local-db.mjs";
import { mail } from "../src/lib/mail.ts";

const db = await createDb();
const rpc = (user, fn, args) => callRpc(db, user, fn, args);
const [ADMIN, SELLER, BUYER] = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()];
for (const [u, n] of [[ADMIN, "Loufa"], [SELLER, "Awa"], [BUYER, "Baba"]])
  await db.query("insert into auth.users (id, raw_user_meta_data, email) values ($1, $2, $3)", [u, JSON.stringify({ given_name: n }), `${n.toLowerCase()}@exemple.test`]);
await db.query("update public.profiles set role = 'admin' where id = $1", [ADMIN]);
const mails = async () => (await db.query("select url, body from net.sent where url like '%/api/mail'")).rows;
const last = async () => rpc(null, "take_mail", { p_ticket: (await mails()).at(-1).body.ticket });
const shop = (name, wa) => ({ shopName: name, firstName: "Awa", fullName: "Awa Fall", promo: "DIT1", bio: "", whatsapp: wa, color: "#ff6b1a", terms: true });

test("mails : éteints par défaut, puis un ticket par étape, à usage unique", async () => {
  await rpc(SELLER, "save_shop", { p: shop("Chez Awa", "77 000 05 01") });
  const sid = (await rpc(SELLER, "my_state")).shop.id;
  const pid = await rpc(SELLER, "save_product", { p: { name: "Fataya", price: 100, category: "manger", images: [`${SELLER}/${crypto.randomUUID()}.webp`], available: true } });
  const order = () => rpc(BUYER, "place_order", { p_shop: sid, p_items: [{ id: pid, qty: 3 }], p_name: "Baba Sarr", p_phone: "77 123 45 67" });
  const newest = async () => (await db.query("select id from public.orders order by created_at desc limit 1")).rows[0].id;
  await rpc(ADMIN, "admin_shop", { p_shop: sid, p_status: "active" });
  await order();
  assert.equal((await mails()).length, 0, "sans adresse d'envoi, rien ne part");

  await db.query("insert into private.config values ('mail_url', 'https://exemple.test/api/mail')");
  await db.query("update public.shops set status = 'pending' where id = $1", [sid]);
  await rpc(ADMIN, "admin_shop", { p_shop: sid, p_status: "active" });
  assert.equal((await mails()).length, 1);
  const live = await last();
  assert.deepEqual([live.to, live.kind, live.shop], ["awa@exemple.test", "shop_live", "Chez Awa"]);
  assert.equal(await last(), null, "un ticket ne sert qu'une fois");

  await db.query("update public.orders set created_at = created_at - interval '1 day'");
  await order();
  const o = await newest();
  const job = await last();
  assert.deepEqual([job.to, job.kind, job.total, job.items], ["awa@exemple.test", "new_order", 300, [{ name: "Fataya", qty: 3 }]]);
  assert.equal(JSON.stringify(job).includes("123 45 67") || JSON.stringify(job).includes("771234567"), false, "le numéro du client ne part pas dans le mail");
  for (const st of ["accepted", "ready"]) {
    await rpc(SELLER, "set_order_status", { p_order: o, p_status: st });
    const m = await last();
    assert.deepEqual([m.to, m.kind, m.status], ["baba@exemple.test", "order_status", st]);
  }
  const n = (await mails()).length;
  await rpc(SELLER, "set_order_status", { p_order: o, p_status: "done" });
  assert.equal((await mails()).length, n, "pas de mail quand c'est récupéré");

  // Un nouveau compte reçoit la bienvenue, avec ce qui est vraiment en vente.
  const NEW = crypto.randomUUID();
  await db.query("insert into auth.users (id, raw_user_meta_data, email) values ($1, $2, 'coumba@exemple.test')", [NEW, JSON.stringify({ given_name: "Coumba" })]);
  const w = await last();
  assert.deepEqual([w.to, w.kind, w.name, w.products.map((p) => p.name)], ["coumba@exemple.test", "welcome", "Coumba", ["Fataya"]]);
  await rpc(SELLER, "set_available", { p_product: pid, p_on: false });
  await db.query("insert into auth.users (id, raw_user_meta_data, email) values ($1, '{}', 'x@exemple.test')", [crypto.randomUUID()]);
  assert.deepEqual((await last()).products, []);
  await rpc(SELLER, "set_available", { p_product: pid, p_on: true });
  const n2 = (await mails()).length;

  await db.query("insert into public.mail_tickets (user_id, kind, ref) select $1, 'new_order', $2 from generate_series(1, 20)", [SELLER, o]);
  await db.query("update public.orders set created_at = created_at - interval '1 day'");
  await order();
  assert.equal((await mails()).length, n2, "vingt mails par jour au plus");
  await assert.rejects(rpc(BUYER, "mail_tickets", {}));
});

test("mails : le texte des gens ne devient jamais du code", () => {
  const m = mail({ to: "a@b.c", kind: "new_order", shop: "X", buyer: "<img src=x onerror=alert(1)>", code: "A1", total: 1500, pickup: "\"Pavillon\" & co", items: [{ name: "<b>Jus</b>", qty: 2 }] });
  assert.equal(/<img src=x|<b>/.test(m.html), false);
  assert.ok(m.text.includes("2 × <b>Jus</b>") && m.text.includes("1 500 FCFA"));
  const w = mail({ to: "a@b.c", kind: "welcome", name: "<i>Awa</i>", products: [{ id: "1", name: "<b>x</b>", price: 5, image: '"><script>' }] });
  assert.equal(/<i>|<b>|<script/.test(w.html), false);
  const team = mail({ to: "a@b.c", kind: "welcome" }, undefined, undefined, { phone: "+221 70 000 00 00", email: "equipe@exemple.test" });
  assert.ok(team.html.includes("https://wa.me/221700000000") && team.html.includes("mailto:equipe@exemple.test") && team.text.includes("+221 70 000 00 00"));
  for (const status of ["accepted", "ready", "declined"]) assert.ok(mail({ to: "a@b.c", kind: "order_status", status, shop: "X", code: "A1", total: 1, items: [] }).subject.includes("A1"));
});
