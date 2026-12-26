import { test } from "node:test";
import assert from "node:assert/strict";
import { atMost, fold, mix } from "../src/lib/vitrine.ts";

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
