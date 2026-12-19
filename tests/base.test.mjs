// Teste la base (vraies migrations, vrai PostgreSQL en mémoire) : npm test
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { callRpc, createDb, runAs } from "./local-db.mjs";

let db;
const id = (n) => `00000000-0000-4000-8000-00000000000${n}`;
const ADMIN = id(1), AWA = id(2), BABA = id(3), COUMBA = id(4);
const photo = (u) => `${u}/11111111-1111-4111-8111-111111111111.webp`;
const as = (user, sql, params) => runAs(db, user, sql, params);
const rpc = (user, fn, args) => callRpc(db, user, fn, args);
const refused = (p, re) => assert.rejects(p, (e) => re.test(e.message) || assert.fail(`mauvais refus : ${e.message}`));
const shop = (name, wa) => ({ shopName: name, firstName: "Awa", promo: "DIT1", bio: "", whatsapp: wa, color: "#ff6b1a", terms: true });
const product = (u, x = {}) => ({ name: "Jus de madd", price: 300, category: "boissons", images: [photo(u)], available: true, ...x });
const order = (s, items, x = {}) => ({ p_shop: s, p_items: items, p_name: "Baba Sarr", p_phone: "77 123 45 67", ...x });

let awaShop, jus, fataya;

before(async () => {
  db = await createDb();
  for (const [u, n] of [[ADMIN, "Loufa"], [AWA, "Awa"], [BABA, "Baba"], [COUMBA, "Coumba"]])
    await db.query("insert into auth.users values ($1, $2)", [u, JSON.stringify({ given_name: n })]);
  await db.query("update public.profiles set role = 'admin' where id = $1", [ADMIN]);
});

test("aucune table n'est lisible ni modifiable directement", async () => {
  const { rows } = await db.query("select tablename from pg_tables where schemaname = 'public'");
  assert.ok(rows.length > 15);
  for (const { tablename } of rows)
    for (const u of [null, BABA]) {
      await refused(as(u, `select * from public.${tablename}`), /permission denied/);
      await refused(as(u, `delete from public.${tablename}`), /permission denied/);
    }
});

test("un visiteur ne peut appeler que les trois fonctions publiques", async () => {
  const { rows } = await db.query(`select p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and has_function_privilege('anon', p.oid, 'execute') order by 1`);
  assert.deepEqual(rows.map((r) => r.proname), ["catalog", "shop_reviews", "track"]);
  await refused(as(BABA, "select private.admin()"), /permission denied/);
});

test("ouvrir une boutique : invisible tant que l'admin n'a pas validé", async () => {
  await rpc(AWA, "save_shop", { p: shop("Madd & Cô", "77 000 00 01") });
  const st = await rpc(AWA, "my_state");
  awaShop = st.shop.id;
  assert.equal(st.shop.slug, "madd-co");
  assert.equal(st.shop.whatsapp, "221770000001");
  assert.equal(st.shop.status, "pending");
  jus = await rpc(AWA, "save_product", { p: product(AWA, { stock: 3 }) });
  fataya = await rpc(AWA, "save_product", { p: product(AWA, { name: "Fataya", price: 100, category: "manger" }) });
  assert.equal((await rpc(null, "catalog")).vendors.length, 0);
  assert.equal((await rpc(null, "catalog")).products.length, 0);
  await refused(rpc(BABA, "place_order", order(awaShop, [{ id: jus, qty: 1 }])), /plus en ligne/);
  assert.match((await rpc(ADMIN, "my_state")).notices[0].title, /à valider/);
});

test("ouvrir une boutique demande d'accepter les règles", async () => {
  await refused(rpc(COUMBA, "save_shop", { p: { ...shop("Sans règles", "77 000 00 09"), terms: false } }), /règles des vendeurs/);
  const { rows } = await db.query("select terms_at from public.shops where id = $1", [awaShop]);
  assert.ok(rows[0].terms_at);
});

test("logo et couverture : seulement une photo de son dossier", async () => {
  const p = shop("Madd & Cô", "77 000 00 01");
  for (const bad of ["https://ailleurs.com/pixel.png", photo(BABA), "javascript:alert(1)"])
    for (const k of ["logo", "cover"]) await refused(rpc(AWA, "save_shop", { p: { ...p, [k]: bad } }), /Photo non autorisée/);
  await rpc(AWA, "save_shop", { p: { ...p, logo: photo(AWA), cover: photo(AWA) } });
  const { shop: s } = await rpc(AWA, "my_state");
  assert.equal(s.logo, photo(AWA));
  assert.equal(s.cover, photo(AWA));
});

test("les fonctions admin sont refusées aux autres", async () => {
  for (const [f, a] of [["admin_state", {}], ["admin_shop", { p_shop: awaShop, p_status: "active" }], ["admin_change", { p_shop: awaShop, p_accept: true }],
    ["admin_product", { p_product: jus, p_hidden: true, p_reason: "test" }], ["admin_close_report", { p_report: jus }], ["admin_hide_wish", { p_wish: jus }]])
    await refused(rpc(AWA, f, a), /Réservé/);
  await rpc(ADMIN, "admin_shop", { p_shop: awaShop, p_status: "active" });
  const c = await rpc(null, "catalog");
  assert.equal(c.vendors.length, 1);
  assert.equal(c.products.length, 2);
});

test("le numéro du vendeur n'est jamais dans le catalogue", async () => {
  assert.ok(!JSON.stringify(await rpc(null, "catalog")).includes("770000001"));
  assert.equal(await rpc(BABA, "shop_contact", { p_shop: awaShop }), "221770000001");
  await refused(rpc(null, "shop_contact", { p_shop: awaShop }), /permission denied/);
});

test("un vendeur ne touche pas à la boutique d'un autre", async () => {
  await refused(rpc(BABA, "save_product", { p: product(BABA, { id: jus }) }), /Ouvre d'abord/);
  await rpc(BABA, "save_shop", { p: shop("Madd & Co", "770000002") });
  assert.notEqual((await rpc(BABA, "my_state")).shop.slug, "madd-co");
  await refused(rpc(BABA, "save_product", { p: product(BABA, { id: jus, price: 5 }) }), /introuvable/);
  await refused(rpc(BABA, "delete_product", { p_product: jus }), /introuvable/);
  await refused(rpc(BABA, "set_available", { p_product: jus, p_on: false }), /introuvable/);
  await refused(rpc(BABA, "save_product", { p: product(AWA) }), /Photo non autorisée/);
});

test("photos : uniquement dans son dossier", async () => {
  await as(BABA, "insert into storage.objects (bucket_id, name) values ('photos', $1)", [photo(BABA)]);
  await refused(as(BABA, "insert into storage.objects (bucket_id, name) values ('photos', $1)", [photo(AWA)]), /row-level security/);
  assert.equal((await as(AWA, "select * from storage.objects")).length, 0);
});

test("commander : prix et stock viennent de la base, chacun voit le numéro de l'autre", async () => {
  await refused(rpc(null, "place_order", order(awaShop, [{ id: jus, qty: 1 }])), /permission denied/);
  await refused(rpc(AWA, "place_order", order(awaShop, [{ id: jus, qty: 1 }])), /propre boutique/);
  await refused(rpc(BABA, "place_order", order(awaShop, [{ id: jus, qty: 4 }])), /Il ne reste que 3/);
  await refused(rpc(BABA, "place_order", order(awaShop, [{ id: jus, qty: -2 }])), /Quantité/);
  await refused(rpc(BABA, "place_order", order(awaShop, [])), /au moins un/);
  await refused(rpc(BABA, "place_order", order(awaShop, [{ id: jus, qty: 1 }], { p_phone: "12" })), /Numéro/);
  const o = await rpc(BABA, "place_order", order(awaShop, [{ id: jus, qty: 2, price: 1 }, { id: fataya, qty: 1 }], { p_pickup: "12 h 15" }));
  assert.equal(o.total, 700);
  assert.equal(o.items.length, 2);
  assert.equal(o.phone, "221770000001");
  const seller = await rpc(AWA, "my_state");
  assert.equal(seller.shopOrders[0].phone, "221771234567");
  assert.equal(seller.shopProducts.find((p) => p.id === jus).stock, 1);
  assert.match(seller.notices[0].title, /Nouvelle commande/);
  assert.equal((await rpc(COUMBA, "my_state")).orders.length, 0);
});

test("suivi : chacun ses gestes, et l'avis seulement après la remise", async () => {
  const o = (await rpc(BABA, "my_state")).orders[0].id;
  await refused(rpc(COUMBA, "set_order_status", { p_order: o, p_status: "cancelled" }), /introuvable/);
  await refused(rpc(BABA, "set_order_status", { p_order: o, p_status: "accepted" }), /déjà changé/);
  await refused(rpc(BABA, "set_order_status", { p_order: o, p_status: "done" }), /déjà changé/);
  await refused(rpc(BABA, "add_review", { p_order: o, p_rating: 5 }), /récupérée/);
  await rpc(AWA, "set_order_status", { p_order: o, p_status: "accepted" });
  await rpc(AWA, "set_order_status", { p_order: o, p_status: "ready" });
  assert.match((await rpc(BABA, "my_state")).notices[0].title, /prête/);
  await rpc(BABA, "set_order_status", { p_order: o, p_status: "done" });
  await refused(rpc(AWA, "set_order_status", { p_order: o, p_status: "declined" }), /déjà changé/);
  await refused(rpc(COUMBA, "add_review", { p_order: o, p_rating: 1 }), /récupérée/);
  await refused(rpc(BABA, "add_review", { p_order: o, p_rating: 9 }), /check constraint/);
  await rpc(BABA, "add_review", { p_order: o, p_rating: 4, p_comment: "Frais" });
  await rpc(BABA, "add_review", { p_order: o, p_rating: 5, p_comment: "Très frais" });
  const v = (await rpc(null, "catalog")).vendors[0];
  assert.deepEqual([Number(v.rating), v.ratings, v.sales], [5, 1, 1]);
  assert.equal((await rpc(null, "shop_reviews", { p_shop: awaShop }))[0].author, "Baba");
});

test("dernier stock, annulation et « Me prévenir »", async () => {
  const o = await rpc(BABA, "place_order", order(awaShop, [{ id: jus, qty: 1 }]));
  assert.equal((await rpc(null, "catalog")).products.find((p) => p.id === jus).available, false);
  await refused(rpc(COUMBA, "place_order", order(awaShop, [{ id: jus, qty: 1 }])), /plus disponible/);
  await rpc(COUMBA, "toggle_alert", { p_product: jus });
  await rpc(BABA, "set_order_status", { p_order: o.id, p_status: "cancelled" });
  const st = await rpc(COUMBA, "my_state");
  assert.match(st.notices[0].title, /de nouveau disponible/);
  assert.equal(st.alerts.length, 0);
  assert.equal((await rpc(null, "catalog")).products.find((p) => p.id === jus).stock, 1);
});

test("cinq commandes sans réponse au maximum", async () => {
  for (let i = 0; i < 5; i++) await rpc(COUMBA, "place_order", order(awaShop, [{ id: fataya, qty: 1 }], { p_name: "Coumba Fall" }));
  await refused(rpc(COUMBA, "place_order", order(awaShop, [{ id: fataya, qty: 1 }])), /5 commandes sans réponse/);
  await refused(rpc(AWA, "delete_product", { p_product: fataya }), /en cours/);
});

test("boutique validée : changer de nom ou de numéro repasse par l'admin", async () => {
  await rpc(AWA, "save_shop", { p: shop("Banque CBAO", "770000009") });
  let st = await rpc(AWA, "my_state");
  assert.equal(st.shop.shopName, "Madd & Cô");
  assert.equal(st.shop.whatsapp, "221770000001");
  assert.equal(st.shop.change.shopName, "Banque CBAO");
  await rpc(ADMIN, "admin_change", { p_shop: awaShop, p_accept: false });
  st = await rpc(AWA, "my_state");
  assert.equal(st.shop.change, null);
  assert.match(st.notices[0].title, /refusé/);
});

test("ouverture : les abonnés sont prévenus une seule fois par jour", async () => {
  await rpc(COUMBA, "toggle_follow", { p_shop: awaShop });
  for (const on of [false, true, false, true]) await rpc(AWA, "set_selling", { p_on: on });
  const n = (await rpc(COUMBA, "my_state")).notices.filter((x) => x.kind === "open");
  assert.equal(n.length, 1);
  await rpc(COUMBA, "read_notices");
  assert.ok((await rpc(COUMBA, "my_state")).notices.every((x) => x.read));
});

test("signaler, masquer, suspendre : les commandes en cours sont annulées", async () => {
  await rpc(COUMBA, "report", { p_shop: awaShop, p_product: jus, p_reason: "prix", p_details: "Pas le bon prix" });
  assert.equal((await rpc(ADMIN, "admin_state")).reports.length, 1);
  await refused(rpc(ADMIN, "admin_product", { p_product: jus, p_hidden: true }), /raison/);
  await rpc(ADMIN, "admin_product", { p_product: jus, p_hidden: true, p_reason: "Prix trompeur" });
  assert.ok(!(await rpc(null, "catalog")).products.some((p) => p.id === jus));
  await rpc(ADMIN, "admin_shop", { p_shop: awaShop, p_status: "suspended", p_reason: "Trop de plaintes" });
  assert.equal((await rpc(null, "catalog")).vendors.length, 0);
  assert.ok((await rpc(COUMBA, "my_state")).orders.every((o) => o.status === "declined"));
  await refused(rpc(AWA, "save_product", { p: product(AWA) }), /suspendue/);
  await refused(rpc(AWA, "save_shop", { p: shop("Autre", "770000001") }), /suspendue/);
  await rpc(ADMIN, "admin_shop", { p_shop: awaShop, p_status: "active" });
  assert.ok((await rpc(ADMIN, "admin_state")).log.length >= 4);
});

test("« Je cherche » : un vote par personne, cinq par jour", async () => {
  await rpc(BABA, "add_wish", { p_text: "Blouse de labo" });
  await rpc(BABA, "add_wish", { p_text: "  blouse  de LABO " });
  await rpc(COUMBA, "add_wish", { p_text: "blouse de labo" });
  const w = (await rpc(null, "catalog")).wishes;
  assert.deepEqual([w.length, w[0].count], [1, 2]);
  for (const t of ["pastels", "regle", "compas", "colle"]) await rpc(BABA, "add_wish", { p_text: t });
  await refused(rpc(BABA, "add_wish", { p_text: "encore" }), /Cinq/);
});

test("mesures : une personne compte une fois par jour, jamais le vendeur", async () => {
  for (let i = 0; i < 3; i++) await rpc(null, "track", { p_visitor: id(8), p_product: fataya });
  await rpc(AWA, "track", { p_visitor: id(9), p_product: fataya });
  assert.equal((await rpc(AWA, "my_state")).shop.views, 1);
  assert.equal((await rpc(ADMIN, "admin_state")).stats.visitors, 2);
});

test("compte bloqué, puis suppression de compte sans laisser de numéro", async () => {
  await db.query("update public.profiles set blocked = true where id = $1", [COUMBA]);
  await refused(rpc(COUMBA, "place_order", order(awaShop, [{ id: fataya, qty: 1 }])), /bloqué/);
  const o = await rpc(BABA, "place_order", order(awaShop, [{ id: fataya, qty: 1 }]));
  await refused(rpc(BABA, "delete_account"), /en cours/);
  await rpc(BABA, "set_order_status", { p_order: o.id, p_status: "cancelled" });
  await rpc(BABA, "delete_account");
  assert.equal(await rpc(BABA, "my_state"), null);
  const st = await rpc(AWA, "my_state");
  assert.ok(!JSON.stringify(st.shopOrders).includes("Baba Sarr"));
  assert.ok(st.shopOrders.filter((x) => x.buyerName === "Compte supprimé").every((x) => x.phone === ""));
});

test("les nouveaux rayons sont acceptés, un rayon inconnu est refusé", async () => {
  for (const category of ["chaussures", "beaute", "maison"]) await rpc(AWA, "save_product", { p: product(AWA, { name: `Essai ${category}`, category }) });
  await assert.rejects(rpc(AWA, "save_product", { p: product(AWA, { category: "armes" }) }));
});
