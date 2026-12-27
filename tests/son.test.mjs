// Le son des notifications : jamais deux en même temps, jamais aucun.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

async function push(pages) {
  const on = {}, shown = [];
  const self = {
    addEventListener: (n, f) => (on[n] = f),
    location: { origin: "https://x" },
    clients: { matchAll: async () => pages },
    registration: { showNotification: async (t, o) => shown.push(o) },
  };
  vm.runInNewContext(readFileSync("public/sw.js", "utf8"), { self, MessageChannel, setTimeout, Promise, URL });
  let wait;
  on.push({ data: { json: () => ({ title: "Nouvelle commande", href: "/vendeur" }) }, waitUntil: (p) => (wait = p) });
  await wait;
  assert.equal(shown.length, 1);
  return shown[0];
}
const page = (visibilityState, answer, log = []) => ({
  visibilityState,
  log,
  postMessage(m, [port]) {
    log.push(m);
    if (answer !== undefined) port.postMessage(answer);
    port.close?.();
  },
});

test("site fermé : le téléphone sonne et vibre", async () => {
  const n = await push([]);
  assert.equal(n.silent, undefined);
  assert.equal(n.vibrate.length, 5);
});
test("site ouvert : notre son, et le téléphone se tait", async () => {
  const hidden = page("hidden", true), seen = page("visible", true);
  assert.equal((await push([hidden, seen])).silent, true);
  assert.deepEqual([hidden.log.length, seen.log.length], [0, 1]);
});
test("la page refuse ou ne répond pas : le téléphone sonne", async () => {
  assert.equal((await push([page("visible", false)])).silent, undefined);
  assert.equal((await push([page("visible")])).silent, undefined);
});
