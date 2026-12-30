// Teste la base (vraies migrations, vrai PostgreSQL en mémoire) : npm test
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { callRpc, createDb, runAs } from "./local-db.mjs";

let db;
const id = (n) => `00000000-0000-4000-8000-00000000000${n}`;
const ADMIN = id(1), AWA = id(2), BABA = id(3), COUMBA = id(4), STRANGER = "00000000-0000-4000-8000-0000000000aa";
const photo = (u) => `${u}/11111111-1111-4111-8111-111111111111.webp`;
const as = (user, sql, params) => runAs(db, user, sql, params);
const rpc = (user, fn, args) => callRpc(db, user, fn, args);
const refused = (p, re) => assert.rejects(p, (e) => re.test(e.message) || assert.fail(`mauvais refus : ${e.message}`));
const shop = (name, wa) => ({ shopName: name, firstName: "Awa", fullName: "Awa Fall", promo: "DIT1", bio: "", whatsapp: wa, color: "#ff6b1a", terms: true });
const product = (u, x = {}) => ({ name: "Jus de madd", price: 300, category: "boissons", images: [photo(u)], available: true, ...x });
const order = (s, items, x = {}) => ({ p_shop: s, p_items: items, p_name: "Baba Sarr", p_phone: "77 123 45 67", ...x });

let awaShop, jus, fataya;

before(async () => {
  db = await createDb();
  for (const [u, n] of [[ADMIN, "Loufa"], [AWA, "Awa"], [BABA, "Baba"], [COUMBA, "Coumba"], [STRANGER, "Omar"]])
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

test("un visiteur ne peut appeler que les fonctions publiques", async () => {
  const { rows } = await db.query(`select p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and has_function_privilege('anon', p.oid, 'execute') order by 1`);
  assert.deepEqual(rows.map((r) => r.proname), ["catalog", "forget_push", "group_link", "shop_reviews", "take_mail", "take_push", "take_whatsapp", "track"]);
  await refused(as(BABA, "select private.admin()"), /permission denied/);
});

test("le lien du groupe WhatsApp : lu par tous, changé par un admin seulement", async () => {
  const link = "https://chat.whatsapp.com/AbCdEfGhIjKlMnOpQrStUv";
  assert.equal(await rpc(null, "group_link"), null);
  await refused(rpc(BABA, "admin_group_link", { p_link: link }), /./);
  for (const bad of ["https://exemple.com/x", "https://chat.whatsapp.com.pirate.com/AbCdEfGhIjKlMnOpQrStUv", "javascript:alert(1)"])
    await refused(rpc(ADMIN, "admin_group_link", { p_link: bad }), /Colle le lien/);
  await rpc(ADMIN, "admin_group_link", { p_link: ` ${link}?mode=ac ` });
  assert.equal(await rpc(null, "group_link"), link);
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

test("photos seules et moyens de paiement", async () => {
  const mine = async () => (await rpc(AWA, "my_state")).shop;
  await rpc(AWA, "set_shop_image", { p_kind: "logo", p_path: photo(AWA) });
  assert.ok((await mine()).logo.startsWith(AWA));
  await refused(rpc(AWA, "set_shop_image", { p_kind: "logo", p_path: photo(BABA) }), /non autorisée/);
  await refused(rpc(AWA, "set_shop_image", { p_kind: "slug", p_path: null }), /inconnue/);
  await refused(rpc(COUMBA, "set_shop_image", { p_kind: "logo", p_path: photo(COUMBA) }), /Ouvre d'abord/);
  await rpc(COUMBA, "set_photo", { p_path: photo(COUMBA) });
  assert.ok((await rpc(COUMBA, "my_state")).user.photo.startsWith(COUMBA));
  await refused(rpc(COUMBA, "set_photo", { p_path: photo(AWA) }), /invalide/);
  await rpc(COUMBA, "set_photo", {});
  await rpc(AWA, "set_pay", { p_pay: ["especes", "wave", "bitcoin"] });
  assert.deepEqual((await mine()).pay, ["wave", "especes"]);
  await rpc(COUMBA, "photo_trouble", { p_step: "lecture", p_type: "image/jpeg", p_size: 1, p_info: "x".repeat(900) });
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

test("les j'aime : un par personne, jamais sur son propre produit", async () => {
  const likes = async () => (await rpc(null, "catalog", {})).products.find((p) => p.id === fataya).likes;
  await refused(rpc(null, "toggle_like", { p_product: fataya }), /permission denied/);
  await refused(rpc(AWA, "toggle_like", { p_product: fataya }), /ton produit/);
  const n = await likes();
  await rpc(BABA, "toggle_like", { p_product: fataya });
  assert.equal(await likes(), n + 1);
  assert.ok((await rpc(BABA, "my_state")).likes.includes(fataya));
  await rpc(BABA, "toggle_like", { p_product: fataya });
  assert.equal(await likes(), n);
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
  // Une seule personne : l'avis se lit, mais pas encore de note.
  assert.deepEqual([v.rating, v.ratings, v.sales], [null, 1, 1]);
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
  for (const category of ["accessoires", "chaussures", "beaute", "parfums", "jeux", "maison"]) await rpc(AWA, "save_product", { p: product(AWA, { name: `Essai ${category}`, category }) });
  await assert.rejects(rpc(AWA, "save_product", { p: product(AWA, { category: "armes" }) }));
});

test("« J'apporte » : frais, minimum et lieu vérifiés par la base", async () => {
  const buyer = id(5);
  await db.query("insert into auth.users values ($1, $2)", [buyer, JSON.stringify({ given_name: "Dior" })]);
  const base = { ...shop("Madd & Cô", "770000001") };
  const it = [{ id: fataya, qty: 1 }];
  await refused(rpc(buyer, "place_order", order(awaShop, it, { p_delivery: true, p_pickup: "Bloc A" })), /n'apporte plus/);
  await refused(rpc(AWA, "save_shop", { p: { ...base, delivery: { places: ["  "], when: "", fee: 0, min: 0 } } }), /au moins un endroit/);
  await refused(rpc(AWA, "save_shop", { p: { ...base, delivery: { places: ["Bloc A"], when: "", fee: -5, min: 0 } } }), /check constraint/);
  await rpc(AWA, "save_shop", { p: { ...base, delivery: { places: [" Bloc  A ", "Cité", "Bloc A"], when: "Pause de 10 h", fee: 100, min: 200 } } });
  assert.deepEqual((await rpc(null, "catalog")).vendors.find((v) => v.id === awaShop).delivery, { places: ["Bloc A", "Cité"], when: "Pause de 10 h", fee: 100, min: 200 });
  await refused(rpc(buyer, "place_order", order(awaShop, it, { p_delivery: true, p_pickup: "Bloc A" })), /à partir de 200/);
  await refused(rpc(buyer, "place_order", order(awaShop, [{ id: fataya, qty: 2 }], { p_delivery: true })), /où on te/);
  const o = await rpc(buyer, "place_order", order(awaShop, [{ id: fataya, qty: 2 }], { p_delivery: true, p_pickup: "Bloc A, salle 12" }));
  assert.deepEqual([o.total, o.fee, o.delivery], [300, 100, true]);
  for (const st of ["accepted", "ready"]) await rpc(AWA, "set_order_status", { p_order: o.id, p_status: st });
  assert.match((await rpc(buyer, "my_state")).notices[0].title, /arrive avec/);
  await rpc(buyer, "set_order_status", { p_order: o.id, p_status: "done" });
  // Un ancien onglet n'envoie pas le réglage : il reste.
  await rpc(AWA, "save_shop", { p: base });
  assert.equal((await rpc(AWA, "my_state")).shop.delivery.fee, 100);
  await rpc(AWA, "save_shop", { p: { ...base, delivery: null } });
  assert.equal((await rpc(AWA, "my_state")).shop.delivery, null);
  // Sans l'option, pas de frais.
  assert.equal((await rpc(buyer, "place_order", order(awaShop, it))).total, 100);
});

test("options d'un produit : obligatoires, connues, et deux tailles dans la même commande", async () => {
  const p = await rpc(AWA, "save_product", { p: product(AWA, { name: "Baskets", category: "chaussures", price: 5000, stock: 3, options: ["41", "42", "42", " "] }) });
  assert.deepEqual((await rpc(null, "catalog")).products.find((x) => x.id === p).options, ["41", "42"]);
  await refused(rpc(id(5), "place_order", order(awaShop, [{ id: p, qty: 1 }])), /Choisis une option/);
  await refused(rpc(id(5), "place_order", order(awaShop, [{ id: p, qty: 1, option: "60" }])), /Choisis une option/);
  await refused(rpc(id(5), "place_order", order(awaShop, [{ id: p, qty: 2, option: "41" }, { id: p, qty: 2, option: "42" }])), /Il ne reste que 1/);
  const o = await rpc(id(5), "place_order", order(awaShop, [{ id: p, qty: 1, option: "41" }, { id: p, qty: 2, option: "42" }]));
  assert.deepEqual(o.items.map((i) => i.name), ["Baskets (41)", "Baskets (42)"]);
  assert.equal(o.total, 15000);
});

test("boîte à avis : l'admin lit et répond, chacun ne voit que les siens", async () => {
  await rpc(id(5), "send_feedback", { p_kind: "idee", p_text: "Un mode sombre ?" });
  await refused(rpc(id(5), "send_feedback", { p_kind: "idee", p_text: " a " }), /quelques mots/);
  await refused(rpc(id(5), "admin_stats"), /Réservé/);
  await refused(rpc(null, "send_feedback", { p_kind: "idee", p_text: "coucou" }), /permission denied/);
  const f = (await rpc(ADMIN, "admin_stats")).feedback[0];
  assert.deepEqual([f.text, f.author, f.open], ["Un mode sombre ?", "Baba Sarr", true]);
  await refused(rpc(id(5), "admin_feedback", { p_id: f.id, p_reply: "x" }), /Réservé/);
  await rpc(ADMIN, "admin_feedback", { p_id: f.id, p_reply: "Bonne idée" });
  assert.equal((await rpc(id(5), "my_feedback"))[0].reply, "Bonne idée");
  assert.equal((await rpc(AWA, "my_feedback")).length, 0);
  assert.match((await rpc(id(5), "my_state")).notices[0].title, /répondu/);
  for (let i = 0; i < 4; i++) await rpc(id(5), "send_feedback", { p_kind: "bravo", p_text: "Super" });
  await refused(rpc(id(5), "send_feedback", { p_kind: "bravo", p_text: "Encore" }), /Cinq/);
});

test("chiffres : 30 jours, sans trou, et le vendeur ne voit que sa boutique", async () => {
  const a = await rpc(ADMIN, "admin_stats");
  assert.equal(a.days.length, 30);
  assert.equal(a.days[29].visits, 2);
  assert.equal(a.delivered, 1);
  const s = await rpc(AWA, "shop_stats");
  assert.equal(s.days.length, 30);
  assert.equal(s.days.reduce((n, d) => n + d.revenue, 0), 1000);
  assert.equal(s.top[0].name, "Fataya");
  await refused(rpc(id(5), "shop_stats"), /Ouvre d'abord/);
});

const X = "00000000-0000-4000-8000-00000000a030";
const Y = "00000000-0000-4000-8000-00000000a031";

test("faux avis : une voix par personne, pas de note avant trois clients, réponse et contestation", async () => {
  const shopOf = async () => (await rpc(null, "catalog")).vendors.find((v) => v.id === awaShop);
  const buy = async (who, n) => {
    const o = await rpc(who, "place_order", order(awaShop, [{ id: fataya, qty: 1 }], { p_phone: `77200000${n}` }));
    await rpc(AWA, "set_order_status", { p_order: o.id, p_status: "accepted" });
    await rpc(who, "set_order_status", { p_order: o.id, p_status: "done" });
    return o.id;
  };
  await db.query("delete from public.reviews");
  await db.query("update public.orders set status = 'done' where status = 'sent'");
  for (const i of [1, 2, 3]) await rpc(id(5), "add_review", { p_order: await buy(id(5), i), p_rating: 5 });
  assert.deepEqual([(await shopOf()).rating, (await shopOf()).ratings], [null, 1]);
  const people = [X, Y];
  for (const u of people) await db.query("insert into auth.users values ($1, $2)", [u, JSON.stringify({ given_name: "Test" })]);
  const bad = await buy(people[0], 4);
  await rpc(people[0], "add_review", { p_order: bad, p_rating: 1, p_comment: "nul" });
  await rpc(people[1], "add_review", { p_order: await buy(people[1], 5), p_rating: 3 });
  assert.deepEqual([Number((await shopOf()).rating), (await shopOf()).ratings], [3, 3]);
  // Le vendeur répond et conteste, mais ne masque pas. Un autre vendeur ou l'acheteur n'y touche pas.
  await rpc(AWA, "answer_review", { p_order: bad, p_reply: "Désolée" });
  await rpc(AWA, "answer_review", { p_order: bad, p_report: true });
  await refused(rpc(people[0], "answer_review", { p_order: bad, p_reply: "x" }), /Ouvre d'abord/);
  await refused(rpc(AWA, "admin_review", { p_order: bad, p_hidden: true }), /Réservé/);
  const seen = (await rpc(ADMIN, "admin_abuse")).reviews[0];
  assert.deepEqual([seen.id, seen.reply, seen.reported], [bad, "Désolée", true]);
  assert.ok(seen.signs.includes("compte créé le jour de la commande"));
  await rpc(ADMIN, "admin_review", { p_order: bad, p_hidden: true });
  assert.equal((await rpc(null, "shop_reviews", { p_shop: awaShop })).some((r) => r.id === bad), false);
  // Réécrire un avis masqué ne le fait pas revenir.
  await rpc(people[0], "add_review", { p_order: bad, p_rating: 1, p_comment: "encore" });
  assert.equal((await rpc(null, "shop_reviews", { p_shop: awaShop })).some((r) => r.id === bad), false);
});

test("faux avis : plusieurs comptes avec le même numéro ne comptent qu'une voix", async () => {
  const votes = async () => (await rpc(null, "catalog")).vendors.find((v) => v.id === awaShop).ratings;
  const buy = async (who, phone) => {
    const o = await rpc(who, "place_order", order(awaShop, [{ id: fataya, qty: 1 }], { p_phone: phone }));
    await rpc(AWA, "set_order_status", { p_order: o.id, p_status: "accepted" });
    await rpc(who, "set_order_status", { p_order: o.id, p_status: "done" });
    return o.id;
  };
  const [Z1, Z2, Z3] = ["00000000-0000-4000-8000-00000000a041", "00000000-0000-4000-8000-00000000a042", "00000000-0000-4000-8000-00000000a043"];
  for (const u of [Z1, Z2, Z3]) await db.query("insert into auth.users values ($1, $2)", [u, JSON.stringify({ given_name: "Test" })]);
  const before = await votes();
  // Deux comptes, un seul numéro : une voix. Un troisième compte avec son propre numéro : une voix de plus.
  await rpc(Z1, "add_review", { p_order: await buy(Z1, "772000099"), p_rating: 5 });
  await rpc(Z2, "add_review", { p_order: await buy(Z2, "772000099"), p_rating: 5 });
  assert.equal(await votes(), before + 1);
  await rpc(Z3, "add_review", { p_order: await buy(Z3, "772000098"), p_rating: 4 });
  assert.equal(await votes(), before + 2);
  // Les deux avis restent lisibles : seule la note en tient compte.
  const texts = await rpc(null, "shop_reviews", { p_shop: awaShop });
  assert.equal(texts.filter((r) => r.rating === 5 && r.author === "Baba").length >= 2, true);
});

test("triche à la commande : numéro du vendeur, prix monté en douce", async () => {
  const it = [{ id: fataya, qty: 1 }];
  await refused(rpc(X, "place_order", order(awaShop, it, { p_phone: "770000001" })), /numéro du vendeur/);
  await refused(rpc(X, "place_order", order(awaShop, it, { p_total: 99 })), /prix vient de changer/);
});

test("faux client : signalé, bloqué, et tout s'arrête", async () => {
  const o = await rpc(Y, "place_order", order(awaShop, [{ id: fataya, qty: 1 }], { p_total: 100 }));
  await refused(rpc(X, "report_buyer", { p_order: o.id, p_details: "faux" }), /Ouvre d'abord/);
  await rpc(AWA, "report_buyer", { p_order: o.id, p_details: "Il ne répond jamais" });
  await refused(rpc(AWA, "admin_block", { p_user: Y, p_blocked: true, p_reason: "faux" }), /Réservé/);
  await refused(rpc(ADMIN, "admin_block", { p_user: ADMIN, p_blocked: true, p_reason: "faux" }), /admin ne se bloque/);
  const b = (await rpc(ADMIN, "admin_abuse")).buyers[0];
  assert.deepEqual([b.userId, b.details], [Y, "Il ne répond jamais"]);
  await rpc(Y, "set_order_status", { p_order: o.id, p_status: "cancelled" });
  await refused(rpc(Y, "delete_account"), /signalement est en cours/);
  await rpc(ADMIN, "admin_block", { p_user: Y, p_blocked: true, p_reason: "Faux client" });
  await refused(rpc(Y, "place_order", order(awaShop, [{ id: fataya, qty: 1 }])), /bloqué/);
  assert.equal((await rpc(ADMIN, "admin_abuse")).buyers.length, 0);
  // Un vendeur bloqué : sa boutique disparaît aussi.
  await rpc(ADMIN, "admin_block", { p_user: AWA, p_blocked: true, p_reason: "Arnaque" });
  assert.equal((await rpc(null, "catalog")).vendors.some((v) => v.id === awaShop), false);
});

test("robot : le compteur de visites a un plafond", async () => {
  await db.query("insert into public.visits (visitor) select gen_random_uuid() from generate_series(1, 5000)");
  const n = async () => Number((await db.query("select count(*) as n from public.visits")).rows[0].n);
  const before = await n();
  await rpc(null, "track", { p_visitor: X, p_product: fataya });
  assert.equal(await n(), before);
});

test("vidéo d'un produit : TikTok, YouTube, Instagram, et rien d'autre", async () => {
  const V = "00000000-0000-4000-8000-000000000077";
  await db.query("insert into auth.users values ($1, $2)", [V, JSON.stringify({ given_name: "Vidéo" })]);
  await rpc(V, "save_shop", { p: shop("Vidéo Shop", "77 000 00 77") });
  const pid = await rpc(V, "save_product", { p: product(V) });
  const save = (video) => rpc(V, "save_product", { p: product(V, { id: pid, video }) });
  const seen = async () => (await rpc(V, "my_state")).shopProducts[0].video;
  for (const ok of ["https://www.tiktok.com/@esp.market/video/7300000000000000000", "https://www.youtube.com/shorts/abcdefghijk", "https://www.instagram.com/reel/Cabc_123/"]) {
    await save(ok);
    assert.equal(await seen(), ok);
  }
  for (const bad of ["javascript:alert(1)", "https://evil.com/@a/video/7300000000000000000", "https://www.tiktok.com.evil.com/@a/video/7300000000000000000"]) await assert.rejects(save(bad));
  await save("");
  assert.equal(await seen(), null);
});

// ───────── Messagerie ─────────
const chatShop = async (name, wa) => {
  const [seller, buyer] = [crypto.randomUUID(), crypto.randomUUID()];
  for (const [u, n] of [[seller, "Awa"], [buyer, "Baba"]]) await db.query("insert into auth.users values ($1, $2)", [u, JSON.stringify({ given_name: n })]);
  await rpc(seller, "save_shop", { p: shop(name, wa) });
  const sid = (await rpc(seller, "my_state")).shop.id;
  await rpc(ADMIN, "admin_shop", { p_shop: sid, p_status: "active" });
  return { seller, buyer, sid };
};
const older = (t, s) => db.query("update public.messages set created_at = created_at - $2 * interval '1 second' where thread_id = $1", [t, s]);

test("messagerie : écrire, lire, et personne d'autre ne voit", async () => {
  const { seller, buyer, sid } = await chatShop("Chat Un", "77 000 01 01");
  await refused(rpc(seller, "open_thread", { p_shop: sid }), /ta boutique/);
  const t = await rpc(buyer, "open_thread", { p_shop: sid });
  assert.equal(await rpc(buyer, "open_thread", { p_shop: sid }), t);
  assert.equal((await rpc(seller, "my_threads")).length, 0, "une discussion vide ne se voit pas");
  await rpc(buyer, "send_message", { p_thread: t, p_body: "  C'est encore dispo ?  " });
  const [x] = await rpc(seller, "my_threads");
  assert.deepEqual([x.name, x.unread, x.selling, x.last.body], ["Baba", 1, true, "C'est encore dispo ?"]);
  assert.equal((await rpc(seller, "read_thread", { p_thread: t })).messages[0].mine, false);
  assert.equal((await rpc(seller, "my_threads"))[0].unread, 0);
  assert.ok((await rpc(buyer, "read_thread", { p_thread: t })).seen > 0, "« Vu » pour l'acheteur");
  for (const [fn, args] of [["read_thread", {}], ["send_message", { p_body: "coucou" }], ["report_thread", { p_why: "pour voir" }]])
    await refused(rpc(STRANGER, fn, { p_thread: t, ...args }), /introuvable/);
  await refused(rpc(null, "my_threads"), /permission denied/);
  await refused(rpc(STRANGER, "admin_threads"), /admin/i);
  assert.equal((await rpc(ADMIN, "admin_threads")).length, 0, "l'admin ne voit pas une discussion non signalée");
});

test("messagerie : vide, photo d'un autre, rafale refusées", async () => {
  const { seller, buyer, sid } = await chatShop("Chat Deux", "77 000 01 02");
  const t = await rpc(buyer, "open_thread", { p_shop: sid });
  await refused(rpc(buyer, "send_message", { p_thread: t, p_body: "   " }), /Écris/);
  await refused(rpc(buyer, "send_message", { p_thread: t, p_body: "", p_image: photo(seller) }), /non autorisée/);
  await rpc(buyer, "send_message", { p_thread: t, p_image: photo(buyer) });
  for (let i = 0; i < 9; i++) await rpc(buyer, "send_message", { p_thread: t, p_body: `${i}` });
  await refused(rpc(buyer, "send_message", { p_thread: t, p_body: "encore" }), /Attends sa réponse/);
  await db.query("insert into storage.objects (bucket_id, name) values ('messages', $1)", [photo(buyer)]);
  const sees = async (u) => (await as(u, "select 1 from storage.objects where bucket_id = 'messages'")).length;
  assert.deepEqual([await sees(buyer), await sees(seller), await sees(STRANGER), await sees(ADMIN)], [1, 1, 0, 0]);
  await rpc(seller, "report_thread", { p_thread: t, p_why: "Il m'insulte" });
  assert.equal(await sees(ADMIN), 1);
  assert.equal((await rpc(ADMIN, "admin_threads"))[0].bySeller, true);
  await refused(rpc(buyer, "send_message", { p_thread: t, p_body: "?" }), /arrêtée/);
  await rpc(ADMIN, "admin_close_thread", { p_thread: t, p_reopen: true });
  assert.equal(await sees(ADMIN), 0);
  await rpc(seller, "send_message", { p_thread: t, p_body: "On reprend" });
});

test("messagerie : le vendeur écrit à son client, pas à un inconnu", async () => {
  const { seller, buyer, sid } = await chatShop("Chat Trois", "77 000 01 03");
  const p = await rpc(seller, "save_product", { p: product(seller) });
  const o = await rpc(buyer, "place_order", order(sid, [{ id: p, qty: 1 }]));
  const t = await rpc(seller, "open_thread", { p_order: o.id });
  assert.equal(await rpc(buyer, "open_thread", { p_shop: sid }), t, "la même discussion des deux côtés");
  await refused(rpc(STRANGER, "open_thread", { p_order: o.id }), /introuvable/);
});

test("délai de réponse : rien avant cinq réponses, puis la médiane", async () => {
  const { seller, buyer, sid } = await chatShop("Chat Quatre", "77 000 01 04");
  const t = await rpc(buyer, "open_thread", { p_shop: sid });
  const reply = async () => (await rpc(null, "catalog")).vendors.find((v) => v.id === sid)?.reply;
  for (let i = 0; i < 5; i++) {
    assert.equal(await reply(), null);
    await rpc(buyer, "send_message", { p_thread: t, p_body: "?" });
    await older(t, 300);
    await rpc(seller, "send_message", { p_thread: t, p_body: "Oui" });
    await rpc(seller, "send_message", { p_thread: t, p_body: "Viens" });
  }
  assert.ok([5, 6].includes(await reply()), `${await reply()}`);
});

test("notifications : ticket à usage unique, une seule alerte par rafale", async () => {
  const { seller, buyer, sid } = await chatShop("Chat Cinq", "77 000 01 05");
  const sent = async () => (await db.query("select body from net.sent")).rows;
  const n = (await sent()).length;
  const t = await rpc(buyer, "open_thread", { p_shop: sid });
  await rpc(buyer, "send_message", { p_thread: t, p_body: "Salut" });
  assert.equal((await sent()).length, n, "pas d'appareil, pas d'envoi");
  await refused(rpc(seller, "save_push", { p_endpoint: "https://evil.com/fcm.googleapis.com/x", p_p256dh: "k".repeat(87), p_auth: "a".repeat(22) }), /pas pris en charge/);
  await rpc(seller, "save_push", { p_endpoint: "https://fcm.googleapis.com/fcm/send/abc", p_p256dh: "k".repeat(87), p_auth: "a".repeat(22) });
  await rpc(seller, "read_thread", { p_thread: t });
  await rpc(buyer, "send_message", { p_thread: t, p_body: "Tu es là ?" });
  await rpc(buyer, "send_message", { p_thread: t, p_body: "Allo" });
  const now = await sent();
  assert.equal(now.length, n + 1);
  const ticket = now.at(-1).body.ticket;
  const job = await rpc(null, "take_push", { p_ticket: ticket });
  assert.deepEqual([job.title, job.href, job.subs.length], ["Baba t'a écrit", `/messages/${t}`, 1]);
  assert.equal(JSON.stringify(job).includes("Allo"), false, "le texte ne part pas dans la notification");
  assert.equal(await rpc(null, "take_push", { p_ticket: ticket }), null);
});

// ───────── Attaques ─────────
const person = async (name, app = { provider: "google" }) => {
  const u = crypto.randomUUID();
  await db.query("insert into auth.users values ($1, $2, $3, $4)", [u, JSON.stringify({ given_name: name, full_name: `${name} Diop` }), JSON.stringify(app), `${name.toLowerCase().replace(/\W/g, "")}@exemple.sn`]);
  return u;
};

test("attaque : ouvrir une boutique sans être connecté, ou sans dire qui on est", async () => {
  await refused(rpc(null, "save_shop", { p: shop("Fantôme", "77 000 09 01") }), /permission denied/);
  await refused(rpc(crypto.randomUUID(), "save_shop", { p: shop("Fantôme", "77 000 09 01") }), /Connecte-toi/);
  const u = await person("Sans nom");
  await refused(rpc(u, "save_shop", { p: { ...shop("Fantôme", "77 000 09 01"), fullName: "Awa" } }), /nom de famille/);
  await refused(rpc(u, "save_shop", { p: { ...shop("Fantôme", "77 000 09 01"), promo: "" } }), /classe/);
  await refused(rpc(u, "save_shop", { p: { ...shop("Fantôme", ""), whatsapp: "" } }), /WhatsApp invalide/);
});

test("attaque : un robot fabrique des comptes par e-mail", async () => {
  const bot = await person("Robot", { provider: "email", providers: ["email"] });
  assert.equal(await rpc(bot, "my_state"), null);
  await refused(rpc(bot, "add_wish", { p_text: "spam" }), /Connecte-toi/);
  // La vraie personne arrive ensuite avec Google sur la même adresse : elle entre normalement.
  await db.query(`update auth.users set raw_app_meta_data = '{"provider":"email","providers":["email","google"]}' where id = $1`, [bot]);
  assert.equal((await rpc(bot, "my_state")).user.name, "Robot");
});

test("attaque : se faire passer pour l'équipe", async () => {
  const u = await person("ESP Market");
  assert.equal((await rpc(u, "my_state")).user.name, "");
  await refused(rpc(u, "save_shop", { p: shop("E.S.P Markét officiel", "77 000 09 02") }), /réservé/);
  const { buyer, sid, seller } = await chatShop("Vrai Vendeur", "77 000 09 03");
  const p = await rpc(seller, "save_product", { p: product(seller) });
  await refused(rpc(buyer, "place_order", order(sid, [{ id: p, qty: 1 }], { p_name: "Admin ESP-Market" })), /réservé/);
  await rpc(await person("Adminata"), "add_wish", { p_text: "Cahier" });
});

test("attaque : publicité et numéros dans les textes publics", async () => {
  const u = await person("Pub");
  for (const t of ["viens sur wa.me/221", "site-arnaque.com pas cher", "appelle 77 123 45 67", "https://x"]) await refused(rpc(u, "add_wish", { p_text: t }), /Pas de lien/);
  await rpc(u, "add_wish", { p_text: "Thiéb à 1 500 F, taille 42" });
});

test("attaque : du code dans une recherche ou un avis", async () => {
  const u = await person("Curieux");
  for (const t of ["alert()", "<script>alert(1)</script>", "<img src=x onerror=alert(1)>", "' or 1=1", "x; drop table shops", "${7*7}"]) await refused(rpc(u, "add_wish", { p_text: t }), /sans code/);
  for (const t of ["T-shirt(s) noir", "Baskets (taille 42)", "L'or ou l'argent <3", "Chargeur USB-C > 20W"]) await rpc(u, "add_wish", { p_text: t });
});

test("attaque : faire sonner le téléphone du vendeur en modifiant son avis", async () => {
  const { seller, buyer, sid } = await chatShop("Avis En Boucle", "77 000 09 04");
  const p = await rpc(seller, "save_product", { p: product(seller) });
  const o = await rpc(buyer, "place_order", order(sid, [{ id: p, qty: 1 }]));
  for (const s of ["accepted", "done"]) await rpc(seller, "set_order_status", { p_order: o.id, p_status: s });
  for (let i = 0; i < 5; i++) await rpc(buyer, "add_review", { p_order: o.id, p_rating: 1 + i });
  for (let i = 0; i < 4; i++) await rpc(seller, "answer_review", { p_order: o.id, p_reply: i % 2 ? "" : "Merci" });
  const n = async (who) => (await db.query("select count(*)::int as n from public.notifications where user_id = $1 and kind = 'review'", [who])).rows[0].n;
  assert.deepEqual([await n(seller), await n(buyer)], [1, 1]);
  await refused(rpc(buyer, "add_review", { p_order: o.id, p_rating: 1, p_comment: "Achetez au 77 123 45 67" }), /Pas de lien/);
});

test("attaque : un vendeur signalé efface son compte pour effacer les preuves", async () => {
  const { seller, buyer, sid } = await chatShop("Je M'enfuis", "77 000 09 05");
  await rpc(buyer, "report", { p_shop: sid, p_product: null, p_reason: "arnaque", p_details: "Il a pris l'argent" });
  await refused(rpc(seller, "delete_account"), /signalement est en cours/);
  const r = (await rpc(ADMIN, "admin_state")).reports.find((x) => x.shopId === sid);
  await rpc(ADMIN, "admin_close_report", { p_report: r.id });
  await rpc(seller, "delete_account");
});

test("attaque : remplir le stockage avec un compte sans boutique", async () => {
  const u = await person("Stock");
  const add = (i) => as(u, "insert into storage.objects (bucket_id, name) values ('photos', $1)", [`${u}/${i}.webp`]);
  for (let i = 0; i < 10; i++) await add(i);
  await refused(add(10), /row-level security/);
});

test("tableau de bord : l'admin sait qui est derrière chaque boutique, et lui seul", async () => {
  const u = await person("Ndeye");
  await rpc(u, "save_shop", { p: { ...shop("Chez Ndeye", "77 000 09 06"), firstName: "Ndeye", fullName: "Ndeye  Secrète" } });
  const st = await rpc(u, "my_state");
  assert.equal(st.shop.fullName, "Ndeye Secrète");
  const pulse = await rpc(ADMIN, "admin_pulse");
  assert.deepEqual([pulse.owners[st.shop.id].name, pulse.owners[st.shop.id].email, pulse.hours.length], ["Ndeye Secrète", "ndeye@exemple.sn", 24]);
  await rpc(ADMIN, "admin_shop", { p_shop: st.shop.id, p_status: "active" });
  const open = JSON.stringify([await rpc(null, "catalog"), await rpc(BABA, "catalog")]);
  for (const secret of ["Secrète", "exemple.sn", "221770000906"]) assert.equal(open.includes(secret), false, secret);
  for (const who of [u, STRANGER]) await refused(rpc(who, "admin_pulse"), /admin|bloqué/);
  await refused(rpc(null, "admin_pulse"), /permission denied/);
});

test("profil : photo et numéro modifiables, photo vue seulement par le vendeur concerné", async () => {
  const { seller, buyer, sid } = await chatShop("Chez Profil", "77 000 09 07");
  const pic = `${buyer}/11111111-2222-3333-4444-555555555555.webp`;
  await rpc(buyer, "save_profile", { p_name: "  Awa   Fall ", p_phone: "77 111 22 33", p_photo: pic });
  assert.deepEqual((({ name, phone, photo }) => [name, phone, photo])((await rpc(buyer, "my_state")).user), ["Awa Fall", "221771112233", pic]);
  // Ni la photo de quelqu'un d'autre, ni un lien, ni le nom de l'équipe, ni une pub.
  for (const bad of ["https://exemple.sn/a.webp", pic.replace(buyer, seller), `${buyer}/../a.webp`]) await refused(rpc(buyer, "save_profile", { p_name: "Awa", p_photo: bad }), /Photo invalide/);
  await refused(rpc(buyer, "save_profile", { p_name: "ESP Market" }), /réservé/);
  await refused(rpc(buyer, "save_profile", { p_name: "Awa wa.me/221" }), /Pas de lien/);
  await refused(rpc(buyer, "save_profile", { p_name: "A" }), /prénom/);
  await refused(rpc(buyer, "save_profile", { p_name: "Awa", p_phone: "12" }), /invalide/);
  await refused(rpc(null, "save_profile", { p_name: "Awa" }), /permission denied/);
  const p = await rpc(seller, "save_product", { p: product(seller) });
  const o = await rpc(buyer, "place_order", order(sid, [{ id: p, qty: 1 }]));
  assert.equal((await rpc(buyer, "my_state")).user.photo, pic, "commander garde la photo");
  assert.equal((await rpc(seller, "my_state")).shopOrders.find((x) => x.id === o.id).buyerPhoto, pic);
  assert.equal((await rpc(buyer, "my_state")).orders.find((x) => x.id === o.id).buyerPhoto, null);
  const t = await rpc(buyer, "open_thread", { p_shop: sid });
  await rpc(buyer, "send_message", { p_thread: t, p_body: "Salut" });
  assert.deepEqual([(await rpc(seller, "my_threads"))[0].photo, (await rpc(buyer, "my_threads")).find((x) => x.id === t).photo], [pic, null]);
  assert.equal(JSON.stringify([await rpc(null, "catalog"), await rpc(STRANGER, "my_state")]).includes(pic), false);
  await rpc(buyer, "save_profile", { p_name: "Awa" });
  assert.deepEqual((({ phone, photo }) => [phone, photo])((await rpc(buyer, "my_state")).user), [null, null]);
});

test("photos : une boutique suspendue garde la photo de profil, trois envois par jour, un compte bloqué rien", async () => {
  const { seller, sid } = await chatShop("Chez Photo", "77 000 09 08");
  const send = (u) => as(u, "insert into storage.objects (bucket_id, name) values ('photos', $1)", [`${u}/${crypto.randomUUID()}.webp`]);
  await send(seller);
  await db.query("update storage.objects set created_at = now() - interval '2 days' where name like $1", [`${seller}/%`]);
  await db.query("update public.shops set status = 'suspended' where id = $1", [sid]);
  for (let i = 0; i < 3; i++) await send(seller);
  await refused(send(seller), /row-level security/);
  await db.query("update storage.objects set created_at = now() - interval '2 days' where name like $1", [`${seller}/%`]);
  await db.query("update public.profiles set blocked = true where id = $1", [seller]);
  await refused(send(seller), /row-level security/);
});

test("comptes : l'admin voit tout le monde, les autres rien, et personne ne devient admin depuis le site", async () => {
  const list = await rpc(ADMIN, "admin_accounts");
  const { rows } = await db.query("select count(*)::int as n from public.profiles");
  assert.equal(list.length, rows[0].n);
  assert.deepEqual(list.filter((u) => u.admin).map((u) => u.id), [ADMIN]);
  assert.equal(list.some((u) => "photo" in u), false);
  const seller = list.find((u) => u.shop);
  assert.ok(seller.shop.name && seller.phone && seller.createdAt > 0);
  for (const who of [AWA, BABA, STRANGER]) await refused(rpc(who, "admin_accounts"), /admin|bloqué|Connecte-toi/);
  await refused(rpc(null, "admin_accounts"), /permission denied/);
  const user = list.find((u) => !u.admin && !u.blocked).id;
  // Le verrou tient même pour une requête faite avec tous les droits, si elle vient de quelqu'un de connecté.
  await refused(
    db.transaction(async (tx) => {
      await tx.query("select set_config('test.uid', $1, true)", [user]);
      await tx.query("update public.profiles set role = 'admin' where id = $1", [user]);
    }),
    /rôle ne se change pas/,
  );
  await refused(as(user, "update public.profiles set role = 'admin'"), /permission denied/);
  await refused(db.query("insert into public.profiles (id, role) values (gen_random_uuid(), 'admin')"), /ne naît pas admin/);
  // À la main dans la base, ça marche, et l'admin en place est prévenu.
  await db.query("update public.profiles set role = 'admin' where id = $1", [user]);
  assert.ok((await rpc(ADMIN, "my_state")).notices.some((n) => n.title.startsWith("Nouvel admin")));
  await db.query("update public.profiles set role = 'user' where id = $1", [user]);
});

test("produit phare : un seul par boutique, choisi par son vendeur, oublié si le produit disparaît", async () => {
  const { seller, buyer, sid } = await chatShop("Chez Phare", "77 000 08 15");
  const ids = [];
  for (const name of ["Fataya", "Bissap"]) ids.push(await rpc(seller, "save_product", { p: product(seller, { name }) }));
  const star = async () => (await rpc(null, "catalog")).vendors.find((v) => v.id === sid).star;
  assert.equal(await star(), null);
  await rpc(seller, "set_star", { p_product: ids[0] });
  await rpc(seller, "set_star", { p_product: ids[1] });
  assert.equal(await star(), ids[1]);
  assert.equal((await rpc(seller, "my_state")).shop.star, ids[1]);
  const other = await chatShop("Chez Autre", "77 000 08 16");
  await refused(rpc(other.seller, "set_star", { p_product: ids[0] }), /introuvable/);
  await refused(rpc(buyer, "set_star", { p_product: ids[0] }), /boutique/);
  await refused(rpc(null, "set_star", { p_product: ids[0] }), /permission denied/);
  await rpc(seller, "delete_product", { p_product: ids[1] });
  assert.equal(await star(), null);
  await rpc(seller, "set_star", { p_product: ids[0] });
  await rpc(seller, "set_star", { p_product: null });
  assert.equal(await star(), null);
});

test("sauvegarde : personne n'y accède, tout revient après un effacement, rien n'est écrasé", async () => {
  for (const u of [null, BABA, ADMIN]) {
    for (const q of ["select private.backup_now()", "select private.backup_data()", "select private.backup_connect('x', 'y')", "select private.backup_restore(1, 'shops')", "select * from private.backups"])
      await refused(as(u, q), /permission denied/);
  }
  assert.ok((await db.query("select 1 from cron.job where name = 'sauvegarde'")).rows.length);
  const names = (await db.query("select tablename t from pg_tables where schemaname = 'public' and tablename not in ('push_subs', 'push_tickets', 'mail_tickets', 'whatsapp_tickets')")).rows.map((r) => r.t);
  const [{ n }] = (await db.query("select private.backup_now() n")).rows;
  const [{ data }] = (await db.query("select data from private.backups where id = $1", [n])).rows;
  assert.deepEqual(Object.keys(data).filter((k) => k[0] !== "_").sort(), names.sort());
  assert.ok(data.products.length && data.orders.length && data._comptes.length && data._photos);
  assert.ok(!JSON.stringify(data).includes("push_url"));

  // On efface tout, puis on remet table par table, dans n'importe quel ordre, sans prévenir personne.
  await db.exec(`truncate ${names.map((t) => `public.${t}`).join(", ")} cascade`);
  await db.exec("delete from net.sent");
  for (const t of names) await db.query("select private.backup_restore($1, $2)", [n, t]);
  const [{ d: back }] = (await db.query("select private.backup_data() d")).rows;
  const sorted = (rows) => rows.map((r) => JSON.stringify(r)).sort();
  for (const t of names) assert.deepEqual(sorted(back[t]), sorted(data[t]), t);
  assert.equal((await db.query("select 1 from net.sent")).rows.length, 0);

  // Une ligne présente garde sa valeur du jour.
  await db.query("update public.products set price = 999 where id = $1", [data.products[0].id]);
  assert.equal(Number((await db.query("select private.backup_restore($1, 'products') r", [n])).rows[0].r), 0);
  assert.equal((await db.query("select price from public.products where id = $1", [data.products[0].id])).rows[0].price, 999);
  await refused(db.query("select private.backup_restore($1, '_comptes')", [n]), /Rien pour/);
});

test("sauvegarde vers Drive : seulement chez Google, sans les discussions, et 14 jours gardés", async () => {
  const key = "k".repeat(64), url = "https://script.google.com/macros/s/AKfycbx_abc-123/exec";
  for (const bad of ["https://exemple.com/macros/s/abc/exec", "https://script.google.com.pirate.com/macros/s/abc/exec", "http://script.google.com/macros/s/abc/exec"])
    await refused(db.query("select private.backup_connect($1, $2)", [bad, key]), /adresse/);
  await refused(db.query("select private.backup_connect($1, 'court')", [url]), /courte/);
  await db.query("select private.backup_connect($1, $2)", [url, key]);
  const [{ body }] = (await db.query("select body from net.sent where url = $1", [url])).rows;
  assert.equal(body.key, key);
  assert.ok(body.data.shops && body.data.orders);
  for (const t of ["messages", "threads", "visits", "push_subs"]) assert.equal(body.data[t], undefined);
  assert.ok(!JSON.stringify(body.data).includes(key));
  await db.query("update private.backups set made_at = now() - interval '20 days'");
  for (let i = 0; i < 3; i++) await db.query("select private.backup_now()");
  assert.equal((await db.query("select 1 from private.backups")).rows.length, 3);
});

/** Une boutique validée et sa vendeuse. */
const openShop = async (name, wa, x = {}) => {
  const owner = await person("Awa");
  await rpc(owner, "save_shop", { p: { ...shop(name, wa), ...x } });
  await db.query("update public.shops set status = 'active' where owner_id = $1", [owner]);
  return { owner, shop: (await rpc(owner, "my_state")).shop.id };
};

test("commande envoyée deux fois : une seule commande, un seul retrait de stock", async () => {
  const [seller, buyer] = [await openShop("Double Envoi", "770000071"), await person("Awa")];
  const p = await rpc(seller.owner, "save_product", { p: product(seller.owner, { name: "Crêpe sucre", price: 500, stock: 5 }) });
  const args = order(seller.shop, [{ id: p, qty: 2 }], { p_phone: "771110071", p_key: "11111111-0000-4000-8000-000000000071" });
  const [a, b] = [await rpc(buyer, "place_order", args), await rpc(buyer, "place_order", args)];
  assert.equal(a.id, b.id);
  assert.equal((await rpc(buyer, "my_state")).orders.length, 1);
  assert.equal((await rpc(seller.owner, "my_state")).shopProducts[0].stock, 3);
  // Une autre demande a sa propre clé ; sans clé (ancien onglet), tout marche comme avant.
  assert.notEqual((await rpc(buyer, "place_order", { ...args, p_key: "11111111-0000-4000-8000-000000000072" })).id, a.id);
  delete args.p_key;
  await refused(rpc(buyer, "place_order", args), /Il ne reste que 1/);
});

test("prix de départ : 2 × 500 + 1 × dès 300 = 1 300 minimum, et rien n'est engagé sans l'accord du client", async () => {
  const [seller, buyer, other] = [await openShop("Prix Final", "770000073"), await person("Awa"), await person("Omar")];
  const fixe = await rpc(seller.owner, "save_product", { p: product(seller.owner, { name: "Crêpe", price: 500 }) });
  const des = await rpc(seller.owner, "save_product", { p: product(seller.owner, { name: "Crêpe garnie", price: 300, priceFrom: true, stock: 4 }) });
  const both = [{ id: fixe, qty: 2 }, { id: des, qty: 1 }];
  const send = (who, phone) => rpc(who, "place_order", order(seller.shop, both, { p_phone: phone, p_total: 1300 }));
  const o = await send(buyer, "771110073");
  assert.deepEqual([o.total, o.quote, o.proposed], [1300, true, null]);
  assert.deepEqual(o.items.map((i) => i.priceFrom).sort(), [false, true]);
  await refused(rpc(other, "propose_price", { p_order: o.id, p_total: 1 }), /boutique/i);
  const rival = await openShop("Prix Rival", "770000076");
  await refused(rpc(rival.owner, "propose_price", { p_order: o.id, p_total: 2000 }), /introuvable/);
  await refused(rpc(seller.owner, "propose_price", { p_order: o.id, p_total: 0 }), /au moins 5/);
  await rpc(seller.owner, "propose_price", { p_order: o.id, p_total: 1800, p_note: "Avec chocolat" });
  await refused(rpc(seller.owner, "set_order_status", { p_order: o.id, p_status: "accepted" }), /pas encore répondu/);
  await refused(rpc(other, "answer_price", { p_order: o.id, p_ok: true, p_total: 1800 }), /introuvable/);
  await refused(rpc(seller.owner, "answer_price", { p_order: o.id, p_ok: true, p_total: 1800 }), /introuvable/);
  // Le vendeur change encore : l'ancien prix affiché chez le client ne l'engage pas sur le nouveau.
  await rpc(seller.owner, "propose_price", { p_order: o.id, p_total: 1900 });
  await refused(rpc(buyer, "answer_price", { p_order: o.id, p_ok: true, p_total: 1800 }), /vient de changer/);
  assert.equal((await rpc(buyer, "my_state")).orders[0].total, 1300);
  await rpc(buyer, "answer_price", { p_order: o.id, p_ok: true, p_total: 1900 });
  const mine = (await rpc(buyer, "my_state")).orders[0];
  assert.deepEqual([mine.status, mine.total, mine.firstTotal, mine.proposed], ["accepted", 1900, 1300, null]);
  await refused(rpc(seller.owner, "propose_price", { p_order: o.id, p_total: 5000 }), /déjà changé/);
  // Refus : annulée, et le stock revient.
  const no = await send(other, "771110074");
  await rpc(seller.owner, "propose_price", { p_order: no.id, p_total: 9000 });
  await rpc(other, "answer_price", { p_order: no.id, p_ok: false, p_total: 9000 });
  assert.equal((await rpc(other, "my_state")).orders[0].status, "cancelled");
  assert.equal((await rpc(seller.owner, "my_state")).shopProducts.find((x) => x.id === des).stock, 3);
  // Un prix fixe ne se renégocie pas après coup.
  const fixed = await rpc(other, "place_order", order(seller.shop, [{ id: fixe, qty: 1 }], { p_phone: "771110074" }));
  assert.equal(fixed.quote, false);
  await refused(rpc(seller.owner, "propose_price", { p_order: fixed.id, p_total: 800 }), /fixe/);
  // Le produit change de nom et de prix : la commande garde les siens.
  await rpc(seller.owner, "save_product", { p: product(seller.owner, { id: fixe, name: "Autre chose", price: 9999 }) });
  assert.deepEqual((await rpc(other, "my_state")).orders[0].items.map((i) => [i.name, i.price]), [["Crêpe", 500]]);
});

test("lieu de remise : seulement un endroit de la liste du vendeur", async () => {
  const [seller, buyer] = [await openShop("Lieu Sur", "770000075", { delivery: { places: ["Bloc A", "Labo_1"], when: "", fee: 0, min: 0 } }), await person("Awa")];
  const p = await rpc(seller.owner, "save_product", { p: product(seller.owner, { name: "Jus", price: 300 }) });
  const at = (p_pickup) => rpc(buyer, "place_order", order(seller.shop, [{ id: p, qty: 1 }], { p_phone: "771110075", p_delivery: true, p_pickup }));
  await refused(at("Chez moi, chambre 4"), /pas à cet endroit/);
  await refused(at("Bloc Abc, salle 2"), /pas à cet endroit/);
  await refused(at("LaboX1, salle 2"), /pas à cet endroit/);
  assert.equal((await at("Bloc A, salle 2")).delivery, true);
});

test("signalement : un motif est obligatoire, et le même ne part pas deux fois", async () => {
  const [seller, who] = [await openShop("Signale Moi", "770000077"), await person("Awa")];
  await refused(rpc(who, "report", { p_shop: seller.shop, p_product: null, p_reason: "", p_details: "" }), /Choisis un motif/);
  await rpc(who, "report", { p_shop: seller.shop, p_product: null, p_reason: "prix", p_details: "" });
  await refused(rpc(who, "report", { p_shop: seller.shop, p_product: null, p_reason: "prix", p_details: "" }), /déjà signalé/);
});

test("retour arrière de 0024 : il s'exécute, les commandes restent et l'ancien fonctionnement revient", async () => {
  const { readFileSync } = await import("node:fs");
  const [seller, buyer] = [await openShop("Retour", "770000079"), await person("Awa")];
  const p = await rpc(seller.owner, "save_product", { p: product(seller.owner, { name: "Jus", price: 300 }) });
  const args = order(seller.shop, [{ id: p, qty: 1 }], { p_phone: "771110079" });
  await rpc(buyer, "place_order", args);
  await db.exec(readFileSync("supabase/retour/0024_retour.sql", "utf8"));
  await rpc(buyer, "place_order", args);
  assert.equal((await rpc(buyer, "my_state")).orders.length, 2);
  await refused(rpc(buyer, "propose_price", { p_order: args.p_shop, p_total: 5 }), /does not exist/);
});
