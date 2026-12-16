/**
 * Contrôles d'accès appliqués par la base elle-même (RLS, déclencheurs, droits des fonctions).
 * Nécessite la pile Supabase locale : `npx supabase start`.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { anon, makeAdmin, newUser, productInput, service, shopInput, type TestUser } from "../support/supa";

let a: TestUser; // vendeur A
let b: TestUser; // vendeur B
let buyer: TestUser; // acheteur sans boutique
let admin: TestUser;
let shopA: { id: string; status: string; owner_id: string };
let shopB: { id: string };
let productA: { id: string };

beforeAll(async () => {
  [a, b, buyer, admin] = await Promise.all([newUser("vendeur-a"), newUser("vendeur-b"), newUser("acheteur"), newUser("admin")]);
  await makeAdmin(admin);
  const ra = await a.client.from("vendors").insert(shopInput("a")).select("id, status, owner_id").single();
  if (ra.error) throw ra.error;
  shopA = ra.data;
  const rb = await b.client.from("vendors").insert(shopInput("b")).select("id").single();
  if (rb.error) throw rb.error;
  shopB = rb.data;
  const rp = await a.client.from("products").insert(productInput(shopA.id)).select("id").single();
  if (rp.error) throw rp.error;
  productA = rp.data;
});

describe("création de boutique (AN-001, AN-011)", () => {
  it("une nouvelle boutique non vérifiée est en attente, rattachée à son auteur", () => {
    expect(shopA.status).toBe("pending");
    expect(shopA.owner_id).toBe(a.id);
  });

  it("impossible de se donner le statut « validée » ou un autre propriétaire", async () => {
    const u = await newUser("triche");
    const { data, error } = await u.client
      .from("vendors")
      .insert({ ...shopInput("triche"), status: "approved", owner_id: b.id, is_demo: true, follower_count: 999 })
      .select("status, owner_id, is_demo, follower_count")
      .single();
    expect(error).toBeNull();
    expect(data).toEqual({ status: "pending", owner_id: u.id, is_demo: false, follower_count: 0 });
  });

  it("une seule boutique par compte", async () => {
    const { error } = await a.client.from("vendors").insert(shopInput("a2"));
    expect(error).not.toBeNull();
  });

  it("un visiteur ne peut pas créer de boutique", async () => {
    const { error } = await anon().from("vendors").insert(shopInput("anon"));
    expect(error).not.toBeNull();
  });

  it("une boutique en attente n'est pas visible du public", async () => {
    const { data } = await anon().from("vendors").select("id").eq("id", shopA.id);
    expect(data).toEqual([]);
    const { data: own } = await a.client.from("vendors").select("id").eq("id", shopA.id);
    expect(own).toHaveLength(1);
  });
});

describe("isolation entre vendeurs (IDOR)", () => {
  it("B ne peut pas modifier la boutique de A", async () => {
    const { data } = await b.client.from("vendors").update({ shop_name: "Piratée" }).eq("id", shopA.id).select("id");
    expect(data).toEqual([]);
    const { data: check } = await service().from("vendors").select("shop_name").eq("id", shopA.id).single();
    expect(check?.shop_name).toBe("Boutique a");
  });

  it("B ne peut pas ajouter de produit chez A", async () => {
    const { error } = await b.client.from("products").insert(productInput(shopA.id));
    expect(error).not.toBeNull();
  });

  it("B ne peut ni modifier ni supprimer le produit de A", async () => {
    const up = await b.client.from("products").update({ price: 5 }).eq("id", productA.id).select("id");
    expect(up.data).toEqual([]);
    const del = await b.client.from("products").delete().eq("id", productA.id).select("id");
    expect(del.data).toEqual([]);
    const { data } = await service().from("products").select("price").eq("id", productA.id).single();
    expect(data?.price).toBe(500);
  });

  it("B ne peut pas déplacer son produit vers la boutique de A", async () => {
    const pb = await b.client.from("products").insert(productInput(shopB.id)).select("id").single();
    expect(pb.error).toBeNull();
    const { error } = await b.client.from("products").update({ vendor_id: shopA.id }).eq("id", pb.data!.id);
    expect(error).not.toBeNull();
  });

  it("B ne peut pas utiliser une photo rangée dans le dossier de A", async () => {
    const { error } = await b.client.from("products").insert(productInput(shopB.id, { image_path: `${a.id}/${crypto.randomUUID()}.webp` }));
    expect(error?.message).toMatch(/Photo non autorisée/);
  });

  it("B ne peut pas déposer de fichier dans le dossier de A", async () => {
    const { error } = await b.client.storage.from("products").upload(`${a.id}/${crypto.randomUUID()}.webp`, new Blob(["x"], { type: "image/webp" }));
    expect(error).not.toBeNull();
  });

  it("A peut déposer dans son propre dossier", async () => {
    const { error } = await a.client.storage.from("products").upload(`${a.id}/${crypto.randomUUID()}.webp`, new Blob(["x"], { type: "image/webp" }));
    expect(error).toBeNull();
  });
});

describe("colonnes protégées", () => {
  it("un vendeur ne peut pas changer son statut ni ses compteurs", async () => {
    for (const patch of [{ status: "approved" }, { is_demo: true }, { follower_count: 50 }, { owner_id: b.id }]) {
      const { error } = await a.client.from("vendors").update(patch).eq("id", shopA.id);
      expect(error, JSON.stringify(patch)).not.toBeNull();
    }
  });

  it("un vendeur ne peut pas gonfler ses vues ni se démasquer", async () => {
    for (const patch of [{ view_count: 1000 }, { contact_count: 1000 }, { hidden: true }, { is_demo: true }]) {
      const { error } = await a.client.from("products").update(patch).eq("id", productA.id);
      expect(error, JSON.stringify(patch)).not.toBeNull();
    }
  });

  it("le prix est borné par la base (AN-013)", async () => {
    for (const price of [0, 4, 1_000_001]) {
      const { error } = await a.client.from("products").insert(productInput(shopA.id, { price }));
      expect(error, String(price)).not.toBeNull();
    }
  });

  it("stock à zéro → produit indisponible (AN-041)", async () => {
    const { data } = await a.client.from("products").update({ stock: 0 }).eq("id", productA.id).select("available, stock_updated_at").single();
    expect(data?.available).toBe(false);
    expect(data?.stock_updated_at).not.toBeNull();
    await a.client.from("products").update({ stock: null, available: true }).eq("id", productA.id);
  });

  it("personne ne peut modifier son propre profil (rôle, vérification)", async () => {
    const { error } = await a.client.from("profiles").update({ role: "admin", esp_verified: true }).eq("id", a.id);
    expect(error).not.toBeNull();
  });

  it("chacun ne lit que son profil (e-mails privés)", async () => {
    const { data } = await a.client.from("profiles").select("id, email");
    expect(data?.map((p) => p.id)).toEqual([a.id]);
    const { data: pub } = await anon().from("profiles").select("id");
    expect(pub ?? []).toEqual([]);
  });
});

describe("administration (contrôle vertical)", () => {
  it("un vendeur ou un acheteur ne peut pas appeler les fonctions d'administration", async () => {
    for (const u of [a, buyer]) {
      const { error } = await u.client.rpc("admin_set_vendor_status", { p_vendor: shopA.id, p_status: "approved" });
      expect(error?.message).toMatch(/Réservé à l'administration/);
      const ov = await u.client.rpc("admin_overview");
      expect(ov.error).not.toBeNull();
    }
    const { error } = await anon().rpc("admin_set_vendor_status", { p_vendor: shopA.id, p_status: "approved" });
    expect(error).not.toBeNull();
  });

  it("le journal d'administration est invisible aux non-admins", async () => {
    const { data } = await a.client.from("admin_actions").select("id");
    expect(data).toEqual([]);
  });

  it("les compteurs ne peuvent pas être appelés directement (record_event, add_wish)", async () => {
    for (const c of [anon(), a.client]) {
      const r1 = await c.rpc("record_event", { p_product: productA.id, p_kind: "contact", p_viewer: "x" });
      expect(r1.error).not.toBeNull();
      const r2 = await c.rpc("add_wish", { p_text: "spam", p_voter: "x" });
      expect(r2.error).not.toBeNull();
    }
  });

  it("l'admin valide une boutique, l'action est journalisée et le vendeur notifié", async () => {
    const { error } = await admin.client.rpc("admin_set_vendor_status", { p_vendor: shopA.id, p_status: "approved" });
    expect(error).toBeNull();
    const { data: pub } = await anon().from("vendors").select("id").eq("id", shopA.id);
    expect(pub).toHaveLength(1);
    const { data: log } = await admin.client.from("admin_actions").select("action, target_id").eq("target_id", shopA.id);
    expect(log?.some((l) => l.action === "vendor_status")).toBe(true);
    const { data: notes } = await a.client.from("notifications").select("kind");
    expect(notes?.some((n) => n.kind === "shop_approved")).toBe(true);
  });

  it("l'admin masque une annonce : elle disparaît du public, le vendeur la voit encore", async () => {
    await admin.client.rpc("admin_set_product_hidden", { p_product: productA.id, p_hidden: true, p_reason: "test" });
    const { data: pub } = await anon().from("products").select("id").eq("id", productA.id);
    expect(pub).toEqual([]);
    const { data: own } = await a.client.from("products").select("hidden").eq("id", productA.id).single();
    expect(own?.hidden).toBe(true);
    const { data: notes } = await a.client.from("notifications").select("kind, message").eq("kind", "product_hidden");
    expect(notes?.[0]?.message).toContain("test");
    await admin.client.rpc("admin_set_product_hidden", { p_product: productA.id, p_hidden: false });
  });

  it("un admin ne peut pas se retirer ses propres droits", async () => {
    const { error } = await admin.client.rpc("admin_set_user", { p_user: admin.id, p_role: "user" });
    expect(error).not.toBeNull();
  });
});

describe("signalements (AN-010)", () => {
  it("un acheteur signale, ne voit que ses signalements, pas de doublon", async () => {
    const r = await buyer.client.from("reports").insert({ reporter_id: buyer.id, product_id: productA.id, reason: "arnaque" }).select("id, vendor_id").single();
    expect(r.error).toBeNull();
    expect(r.data?.vendor_id).toBe(shopA.id);
    const dup = await buyer.client.from("reports").insert({ reporter_id: buyer.id, product_id: productA.id, reason: "autre" });
    expect(dup.error).not.toBeNull();
    const { data: seenByA } = await a.client.from("reports").select("id");
    expect(seenByA).toEqual([]);
  });

  it("impossible de signaler au nom d'un autre", async () => {
    const { error } = await buyer.client.from("reports").insert({ reporter_id: b.id, product_id: productA.id, reason: "arnaque" });
    expect(error).not.toBeNull();
  });

  it("un visiteur sans compte ne peut pas signaler", async () => {
    const { error } = await anon().from("reports").insert({ product_id: productA.id, reason: "arnaque" });
    expect(error).not.toBeNull();
  });
});

describe("suspension", () => {
  it("un compte suspendu ne peut plus rien publier et sa boutique disparaît", async () => {
    const victim = await newUser("suspendu");
    const s = await victim.client.from("vendors").insert(shopInput("susp")).select("id").single();
    expect(s.error).toBeNull();
    const p = await victim.client.from("products").insert(productInput(s.data!.id)).select("id").single();
    expect(p.error).toBeNull();

    const { error } = await admin.client.rpc("admin_set_user", { p_user: victim.id, p_status: "suspended", p_reason: "test" });
    expect(error).toBeNull();

    const ins = await victim.client.from("products").insert(productInput(s.data!.id));
    expect(ins.error).not.toBeNull();
    const up = await victim.client.from("vendors").update({ bio: "je reviens" }).eq("id", s.data!.id).select("id");
    expect(up.data ?? []).toEqual([]);
    const shop = await victim.client.from("vendors").insert(shopInput("susp2"));
    expect(shop.error).not.toBeNull();
    const rep = await victim.client.from("reports").insert({ reporter_id: victim.id, product_id: productA.id, reason: "autre" });
    expect(rep.error).not.toBeNull();
    const { data: v } = await service().from("vendors").select("status").eq("id", s.data!.id).single();
    expect(v?.status).toBe("suspended");
    // La personne voit le motif (recours possible).
    const { data: notes } = await victim.client.from("notifications").select("kind, message").eq("kind", "account_status");
    expect(notes?.[0]?.message).toMatch(/suspendu : test/);
  });
});

describe("fermeture de boutique (AN-031)", () => {
  it("le vendeur ferme sa boutique : elle disparaît du public", async () => {
    const u = await newUser("ferme");
    const s = await u.client.from("vendors").insert(shopInput("ferme")).select("id").single();
    await admin.client.rpc("admin_set_vendor_status", { p_vendor: s.data!.id, p_status: "approved" });
    const { error } = await u.client.rpc("close_my_shop");
    expect(error).toBeNull();
    const { data } = await anon().from("vendors").select("id").eq("id", s.data!.id);
    expect(data).toEqual([]);
  });
});

describe("compteurs honnêtes (AN-008)", () => {
  it("un contact compte une fois par personne et par jour, jamais pour le vendeur lui-même", async () => {
    const before = (await service().from("products").select("contact_count").eq("id", productA.id).single()).data!.contact_count;
    for (let i = 0; i < 3; i++) await service().rpc("record_event", { p_product: productA.id, p_kind: "contact", p_viewer: "visiteur-0000000001" });
    await service().rpc("record_event", { p_product: productA.id, p_kind: "contact", p_viewer: "visiteur-0000000002" });
    await service().rpc("record_event", { p_product: productA.id, p_kind: "contact", p_viewer: "vendeur-000000000001", p_user: a.id });
    const after = (await service().from("products").select("contact_count").eq("id", productA.id).single()).data!.contact_count;
    expect(after - before).toBe(2);
  });
});

describe("« Me prévenir » sur un autre appareil (AN-009)", () => {
  it("l'acheteur est notifié côté serveur quand le vendeur remet le produit", async () => {
    await a.client.from("products").update({ available: false }).eq("id", productA.id);
    const al = await buyer.client.from("alerts").insert({ user_id: buyer.id, product_id: productA.id });
    expect(al.error).toBeNull();
    await a.client.from("products").update({ available: true }).eq("id", productA.id);
    const { data } = await buyer.client.from("notifications").select("kind, product_id").eq("kind", "back_in_stock");
    expect(data?.some((n) => n.product_id === productA.id)).toBe(true);
    // L'alerte est consommée : pas de doublon au prochain retour.
    const { data: left } = await buyer.client.from("alerts").select("product_id").eq("product_id", productA.id);
    expect(left).toEqual([]);
  });

  it("personne ne peut créer une alerte au nom d'un autre", async () => {
    const { error } = await buyer.client.from("alerts").insert({ user_id: b.id, product_id: productA.id });
    expect(error).not.toBeNull();
  });
});
