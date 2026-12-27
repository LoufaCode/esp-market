// La recherche, les prix et les classes : des fonctions pures, testées sans base ni navigateur.
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

// Le code du site écrit « ./catalog » ; Node veut « ./catalog.ts ».
registerHooks({ resolve: (s, c, next) => next(/^\.{1,2}\/[\w./-]+$/.test(s) && !/\.\w+$/.test(s) ? `${s}.ts` : s, c) });
const { search } = await import("../src/lib/search.ts");
const { classesOf, formatPrice, isLive, isMinimum, orderMessage, orderTotal, priceLabel, unitOf } = await import("../src/lib/catalog.ts");

const at = Date.parse("2026-12-27T12:00:00Z");
const vendors = [["a", "Chez Mame"], ["b", "La Crêperie du bloc"], ["c", "Beauté ESP"]].map(([id, shopName]) => ({ id, slug: id, shopName, firstName: "Awa", selling: true, status: "active", star: null }));
const product = (id, vendorId, name, category, x = {}) => ({ id, vendorId, name, category, price: 500, description: "", images: [], orders: 0, createdAt: 1, available: true, stock: null, ...x });
const products = [
  product("1", "a", "Crêpe au chocolat", "manger"),
  product("2", "a", "Crêpes sucrées", "manger"),
  product("3", "c", "Crème hydratante", "beaute"),
  product("4", "a", "Sticker ESP", "fournitures"),
  product("5", "b", "Gaufre", "manger"),
];
const ids = (q, list = products) => search({ products: list, vendors, at }, q).map((p) => p.id).sort();

test("« crepes » et « crêpes » trouvent les crêpes, jamais la crème", () => {
  for (const q of ["crepes", "crêpes", "CRÊPE", "  crepe "]) assert.deepEqual(ids(q).filter((x) => x !== "5"), ["1", "2"], q);
  for (const q of ["crepes", "crêpes"]) assert.ok(!ids(q).includes("3"), q);
});
test("« crème » trouve la crème, jamais les crêpes, même sans crème en vente", () => {
  assert.deepEqual(ids("crème"), ["3"]);
  assert.deepEqual(ids("creme", products.filter((p) => p.id !== "3")), []);
  assert.deepEqual(ids("crepes", products.filter((p) => p.id === "3")), []);
});
test("« crêperie » trouve la boutique et les crêpes", () => {
  assert.deepEqual(ids("crêperie"), ["1", "2", "5"]);
  assert.equal(search({ products, vendors, at }, "crêperie")[0].id, "5", "la boutique qui porte ce nom d'abord");
});
test("une faute de frappe simple marche, seulement si le mot exact ne donne rien", () => {
  assert.deepEqual(ids("stiker"), ["4"]);
  assert.deepEqual(ids("stickers"), ["4"]);
  assert.deepEqual(ids("zzzzz"), []);
  assert.deepEqual(ids(""), []);
});
test("le nom passe avant la description", () => {
  const list = [product("d", "a", "Sac", "mode", { description: "Offert avec un jus" }), product("n", "a", "Jus de madd", "boissons")];
  assert.equal(search({ products: list, vendors, at }, "jus")[0].id, "n");
});

test("prix : écrits en FCFA, « Dès » pour un prix de départ, « minimum » tant que rien n'est accepté", () => {
  assert.equal(formatPrice(1300), "1 300 FCFA");
  assert.equal(priceLabel({ price: 300, priceFrom: true }), "Dès 300 FCFA");
  const o = { total: 2 * 500 + 300, quote: true, status: "sent", code: "A1", items: [{ qty: 2, name: "Crêpe" }], note: "" };
  assert.equal(orderTotal(o), "1 300 FCFA minimum");
  assert.match(orderMessage(o), /Total : 1 300 FCFA minimum/);
  assert.equal(orderTotal({ ...o, status: "accepted" }), "1 300 FCFA");
  assert.equal(isMinimum({ status: "sent" }), false, "une commande d'avant la migration n'a pas ce champ");
});
test("quantité du prix : un montant retapé ne s'affiche pas, une vraie quantité si", () => {
  for (const x of ["", "100f", "100 F", "1 000 FCFA", "500", "/ 100f", "250 francs"]) assert.equal(unitOf(x), "", x);
  for (const x of ["/ paquet", "les 3", "/ 100 g", "33 cl", "/ heure"]) assert.equal(unitOf(x), x);
});
// Le stock épuisé est déjà compté dans « available » par la base (product_json).
test("disponible : en vente, visible, avant l'heure, boutique ouverte", () => {
  const [v] = vendors;
  assert.equal(isLive(products[0], v), true);
  for (const x of [{ available: false }, { hidden: true }, { expired: true }]) assert.equal(isLive({ ...products[0], ...x }, v), false, JSON.stringify(x));
  assert.equal(isLive(products[0], { ...v, selling: false }), false);
  assert.equal(isLive(products[0], undefined), false);
});
test("classes : le DESCAF seulement en Gestion, aucune classe pour le personnel", () => {
  assert.ok(classesOf("Gestion").includes("DESCAF1"));
  assert.ok(!classesOf("Génie civil").includes("DESCAF1"));
  assert.deepEqual(classesOf("Personnel de l'ESP"), []);
});
