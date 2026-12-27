/** Base locale de développement : vraies migrations, boutiques d'essai. Perdue à l'arrêt du serveur. */
import { callRpc, createDb } from "../../../tests/local-db.mjs";
import { PHOTOS, type PhotoId } from "../photos";
import { PRODUCTS, SHOPS, WISHES } from "./seed";

type Db = Awaited<ReturnType<typeof createDb>>;
const g = globalThis as unknown as { espDb?: Promise<Db>; espPhotos?: Map<string, { type: string; data: ArrayBuffer }> };
export const photos = (g.espPhotos ??= new Map());

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
export const ACCOUNTS = [
  { id: uuid(1), name: "Loufa", role: "admin" },
  { id: uuid(2), name: "Baba", role: "acheteur" },
  { id: uuid(3), name: "Coumba", role: "nouvelle, sans boutique" },
  ...SHOPS.map((s, i) => ({ id: uuid(10 + i), name: s.firstName, role: s.shopName })),
];

export const getDb = () => (g.espDb ??= seed());

async function seed() {
  const db = await createDb();
  for (const a of ACCOUNTS) await db.query("insert into auth.users values ($1, $2)", [a.id, JSON.stringify({ given_name: a.name })]);
  await db.query("update profiles set role = 'admin' where id = $1", [uuid(1)]);
  // L'interrupteur « Mes commandes sur WhatsApp » se voit ici ; aucun message ne part.
  await db.query("insert into private.config values ('whatsapp_url', 'http://localhost/rien')");
  for (let i = 0; i < 30; i++) await db.query("insert into auth.users values ($1, $2)", [uuid(100 + i), JSON.stringify({ given_name: ["Awa", "Omar", "Ndeye", "Papa", "Sokhna"][i % 5] })]);

  for (const [i, s] of SHOPS.entries())
    await db.query(
      `insert into shops (id, owner_id, slug, shop_name, first_name, promo, bio, color, whatsapp, selling, status, created_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'active', now() - interval '30 days' + $11 * interval '1 day')`,
      [uuid(200 + i), uuid(10 + i), s.slug, s.shopName, s.firstName, s.promo, s.bio, s.color, s.whatsapp, (s as { selling?: boolean }).selling ?? true, i],
    );
  const idOf = new Map(SHOPS.map((s, i) => [s.id, uuid(200 + i)]));
  let k = 0;
  for (const [i, p] of PRODUCTS.entries()) {
    const imgs = [p.pic, `${p.pic}-2`, `${p.pic}-3`].filter((x): x is PhotoId => x in PHOTOS).map((x) => PHOTOS[x].src);
    await db.query(
      `insert into products (id, shop_id, name, price, old_price, unit, category, images, description, available, until, stock, created_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, now() - $13 * interval '1 hour')`,
      [uuid(300 + i), idOf.get(p.shop), p.name, p.price, p.oldPrice ?? null, p.unit ?? "", p.category, imgs, p.description, p.available, p.until ?? null, p.stock ?? null, 400 - i * 9],
    );
    // De vraies commandes d'essai : les chiffres affichés viennent toujours d'elles.
    for (let j = 0; j < Math.round(p.orders / 3); j++) {
      const id = uuid(1000 + k), buyer = uuid(100 + (k % 30));
      await db.query(
        `insert into orders (id, code, buyer_id, shop_id, buyer_name, buyer_phone, total, status, created_at)
         values ($1, $2, $3, $4, 'Awa Fall', '221770000099', $5, 'done', now() - $6 * interval '1 hour')`,
        [id, `T${String(k).padStart(5, "0")}`, buyer, idOf.get(p.shop), p.price, 4 + (k * 7) % 160],
      );
      await db.query("insert into order_items values ($1, 1, $2, $3, $4, 1)", [id, uuid(300 + i), p.name, p.price]);
      if (j % 4 === 0) await db.query("insert into reviews (order_id, shop_id, buyer_id, author, rating, comment) values ($1, $2, $3, $4, $5, $6)", [id, idOf.get(p.shop), buyer, ["Awa", "Omar", "Ndeye"][k % 3], k % 5 === 0 ? 4 : 5, ["Bien servi, à l'heure.", "", "Je reprendrai."][k % 3]]);
      k++;
    }
  }
  for (const [i, w] of WISHES.entries()) for (let j = 0; j < 4 - i; j++) await callRpc(db, uuid(100 + j), "add_wish", { p_text: w });
  for (let j = 0; j < 12; j++) await callRpc(db, uuid(100 + j), "toggle_follow", { p_shop: uuid(200 + (j % 4)) });
  // De quoi regarder « J'apporte », les choix, les avis et les courbes.
  await db.query(`update shops set delivers = true, delivery_places = '{Salles de cours,Bibliothèque,Cité}', delivery_when = 'Pauses de 10 h et de 13 h', delivery_fee = 100, delivery_min = 300 where slug = 'madd-and-co'`);
  await db.query(`update shops set delivers = true, delivery_places = '{Bloc A,Labos}' where slug = 'cafe-touba-cheikh' or slug = 'chez-mame'`);
  await db.query(`update products set options = '{38,39,40,41,42,43,44}' where name = 'Baskets rouges'`);
  for (let i = 0; i < 30; i++) for (let j = 0; j < 6 + ((i * 7) % 19) + (29 - i); j++) await db.query("insert into visits (day, visitor) values (current_date - $1::int, gen_random_uuid())", [i]);
  for (let i = 0; i < 20; i++) for (let j = 0; j < (i * 5) % 9; j++) await db.query("insert into product_views (day, product_id, visitor) values (current_date - $1::int, $2, gen_random_uuid())", [i, uuid(300 + (j % 4))]);
  await db.query(`update products set price_from = true where name = 'Cours de RDM'`);
  await db.query(`update reviews set reported = true where order_id in (select order_id from reviews where comment <> '' limit 1)`);
  await callRpc(db, uuid(2), "send_feedback", { p_kind: "idee", p_text: "Ce serait bien de pouvoir payer avec Wave." });
  await callRpc(db, uuid(10), "send_feedback", { p_kind: "souci", p_text: "Ma photo de couverture est un peu coupée sur téléphone." });
  // De quoi essayer l'admin : une boutique à valider, une boutique vide, une commande sans réponse, un signalement.
  const newShop = (shopName: string, whatsapp: string) => ({ p: JSON.parse(JSON.stringify({ shopName, firstName: "Awa", fullName: "Awa Ndiaye", promo: "DIC2 Informatique", bio: "Accessoires faits main", whatsapp, color: "#7048e8", terms: true })) });
  await callRpc(db, uuid(100), "save_shop", newShop("Perles d'Awa", "77 000 05 01"));
  await callRpc(db, uuid(105), "save_shop", newShop("Boutique vide", "77 000 05 02"));
  await db.query("update shops set status = 'active' where shop_name = 'Boutique vide'");
  await db.query("insert into orders (id, code, buyer_id, shop_id, buyer_name, buyer_phone, total, status, created_at) values ($1, 'ATT001', $2, $3, 'Omar', '221770000098', 700, 'sent', now() - interval '5 hours')", [uuid(9001), uuid(101), uuid(200)]);
  await db.query("insert into order_items (order_id, position, name, price, qty) values ($1, 1, 'Commande en attente', 700, 1)", [uuid(9001)]);
  await callRpc(db, uuid(2), "report", { p_shop: uuid(201), p_product: null, p_reason: "prix", p_details: "Le prix n'est pas le même sur place." });
  return db;
}

export async function callLocal(user: string | null, fn: string, args: Record<string, unknown>) {
  return callRpc(await getDb(), user, fn, args);
}
