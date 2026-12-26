import { test } from "node:test";
import assert from "node:assert/strict";
import { atMost, fair, fold, mix, newest, once } from "../src/lib/vitrine.ts";

const vendors = ["gros", "b", "c"].map((id) => ({ id }));
const make = (vendorId, n, orders = 0) => Array.from({ length: n }, (_, i) => ({ id: `${vendorId}${i}`, vendorId, orders, createdAt: i }));
const all = [...make("gros", 60, 9), ...make("b", 2), ...make("c", 1)];

test("une boutique de 60 produits, même très commandés, ne cache pas les petites", () => {
  for (let day = 0; day < 3; day++) {
    const out = mix(all, vendors, day * 86_400_000);
    assert.equal(out.length, 63);
    assert.equal(new Set(out.slice(0, 3).map((p) => p.vendorId)).size, 3);
    assert.ok(out.slice(0, 5).filter((p) => p.vendorId === "gros").length <= 2);
  }
});

test("chaque boutique a son jour en tête", () => {
  assert.equal(new Set([0, 1, 2].map((d) => mix(all, vendors, d * 86_400_000)[0].vendorId)).size, 3);
});

test("une rangée de l'accueil : deux produits par boutique au plus", () => {
  assert.deepEqual(atMost(all).map((p) => p.vendorId), ["gros", "gros", "b", "b", "c"]);
});

test("le produit phare passe avant les plus commandés de sa boutique", () => {
  const list = [...make("b", 3, 9), { id: "phare", vendorId: "b", orders: 0, createdAt: 0 }];
  assert.equal(mix(list, [{ id: "b", star: "phare" }], 0)[0].id, "phare");
});

test("fold : une boutique garde trois places, le reste va dans une carte", () => {
  const p = (id, vendorId) => ({ id, vendorId });
  const f = fold([p("a", 1), p("b", 1), p("x", 2), p("c", 1), p("d", 1), p("e", 1)]);
  assert.deepEqual(f.items.map((i) => i.id), ["a", "b", "x", "c"]);
  assert.deepEqual(f.more.map((m) => [m.vendorId, m.hidden.length]), [[1, 2]]);
  const one = fold([p("a", 1), p("b", 1), p("c", 1), p("d", 1)]);
  assert.equal(one.items.length, 4);
  assert.equal(one.more.length, 0);
});

test("fair : à chaque tour, chaque boutique passe une fois en tête, et l'ordre change d'un tour à l'autre", () => {
  const shops = Array.from({ length: 20 }, (_, i) => ({ id: `s${i}` }));
  const tour = (k) => shops.map((_, i) => fair(shops, (k * 20 + i) * 600_000));
  for (let k = 0; k < 5; k++) assert.equal(new Set(tour(k).map((o) => o[0].id)).size, 20);
  assert.equal(new Set([0, 1, 2, 3, 4].map((k) => tour(k)[0].map((x) => x.id).join())).size, 5);
  // 15 places pour 20 boutiques : chacune est visible aussi souvent.
  const seen = new Map();
  for (const o of tour(3)) for (const x of o.slice(0, 15)) seen.set(x.id, (seen.get(x.id) ?? 0) + 1);
  assert.deepEqual([...new Set(seen.values())], [15]);
});

test("tricheur : le même article dans neuf rayons n'a qu'une place", () => {
  const p = (id, vendorId, name, createdAt) => ({ id, vendorId, name, price: 500, createdAt });
  const out = once([p("a", "x", "Sticker  Naruto", 2), p("b", "x", "sticker naruto", 1), p("c", "y", "Sticker Naruto", 3)]);
  assert.deepEqual(out.map((x) => x.id), ["b", "c"]);
});

test("tricheur : republier dix articles d'un coup ne prend pas toute la tête des nouveautés", () => {
  const p = (vendorId, i, createdAt) => ({ id: `${vendorId}${i}`, vendorId, createdAt });
  const list = [...Array.from({ length: 10 }, (_, i) => p("gros", i, 100 + i)), p("b", 0, 50), p("c", 0, 40)];
  assert.deepEqual(newest(list).slice(0, 4).map((x) => x.vendorId), ["gros", "b", "c", "gros"]);
});
