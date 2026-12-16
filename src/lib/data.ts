import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "./supabase/server";
import { createPublicClient } from "./supabase/public";
import { requestNow } from "./server/now";
import type { CategoryId, Notification, Product, Vendor, Viewer, Wish } from "./types";

/* Couche d'accès aux données : toutes les lectures passent par ici, côté serveur, avec la session
   de la personne. La base applique la RLS : ce module ne contourne jamais les droits. */

type Row = Record<string, unknown>;

const VENDOR_COLS = "id, slug, shop_name, first_name, promo, bio, whatsapp, color, logo_path, selling, status, is_demo, follower_count";
const PRODUCT_COLS =
  "id, vendor_id, name, price, old_price, unit, category, image_path, gallery, description, available, available_until, stock, stock_updated_at, hidden, is_demo, view_count, contact_count, waiting_count, created_at";

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function toVendor(r: Row): Vendor {
  return {
    id: r.id as string,
    slug: r.slug as string,
    shopName: r.shop_name as string,
    firstName: r.first_name as string,
    promo: (r.promo as string) ?? "",
    bio: (r.bio as string) ?? "",
    whatsapp: r.whatsapp as string,
    color: r.color as string,
    logo: (r.logo_path as string | null) ?? null,
    selling: Boolean(r.selling),
    status: r.status as Vendor["status"],
    isDemo: Boolean(r.is_demo),
    followers: Number(r.follower_count ?? 0),
  };
}

export function toProduct(r: Row, now: number): Product {
  const stockAt = r.stock_updated_at ? new Date(r.stock_updated_at as string).getTime() : 0;
  return {
    id: r.id as string,
    vendorId: r.vendor_id as string,
    name: r.name as string,
    price: Number(r.price),
    oldPrice: r.old_price === null || r.old_price === undefined ? null : Number(r.old_price),
    unit: (r.unit as string) ?? "",
    category: r.category as CategoryId,
    imagePath: (r.image_path as string | null) ?? null,
    gallery: (r.gallery as string[] | null) ?? [],
    description: (r.description as string) ?? "",
    available: Boolean(r.available),
    until: (r.available_until as string | null) ?? null,
    stock: r.stock === null || r.stock === undefined ? null : Number(r.stock),
    stockFresh: now - stockAt < 24 * 3600 * 1000,
    hidden: Boolean(r.hidden),
    isDemo: Boolean(r.is_demo),
    views: Number(r.view_count ?? 0),
    contacts: Number(r.contact_count ?? 0),
    waiting: Number(r.waiting_count ?? 0),
    createdAt: r.created_at as string,
  };
}

function fail(what: string, error: { message: string } | null): never {
  // Pendant un pré-rendu interrompu par Next.js, la requête est volontairement abandonnée : rien à signaler.
  if (!error?.message?.includes("During prerendering")) console.error(`[data] ${what}:`, error?.message);
  throw new Error(`Impossible de charger ${what}. Vérifie ta connexion et réessaie.`);
}

/* ───────────── Session ───────────── */

export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return null;
  const { data: p } = await supabase
    .from("profiles")
    .select("id, email, role, status, esp_verified, verification_requested_at, suspended_reason")
    .eq("id", id)
    .maybeSingle();
  if (!p) return null;
  return {
    id: p.id,
    email: p.email,
    role: p.role,
    status: p.status,
    espVerified: p.esp_verified,
    verificationRequested: Boolean(p.verification_requested_at),
    suspendedReason: p.suspended_reason,
  };
});

export async function requireViewer(next: string): Promise<Viewer> {
  const v = await getViewer();
  if (!v) redirect(`/connexion?next=${encodeURIComponent(next)}`);
  return v;
}

/** L'administration n'existe pas pour les autres (404 plutôt que « accès refusé »). */
export async function requireAdmin(): Promise<Viewer> {
  const v = await getViewer();
  if (!v || v.role !== "admin" || v.status !== "active") notFound();
  return v;
}

/* ───────────── Catalogue public ───────────── */

export type Catalog = { products: Product[]; vendors: Vendor[]; trending: { productId: string; contacts: number }[]; at: number };

/**
 * Catalogue public, mis en cache une minute et rendu dans le HTML (visible même sans JavaScript).
 * Toute modification par un vendeur ou l'administration l'expire aussitôt (tag « catalog »).
 */
export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheTag("catalog");
  cacheLife("minutes");
  const supabase = createPublicClient();
  const at = Date.now();
  const [v, p, t] = await Promise.all([
    supabase.from("vendors").select(VENDOR_COLS).eq("status", "approved").order("created_at"),
    supabase
      .from("products")
      .select(`${PRODUCT_COLS}, vendors!inner(status)`)
      .eq("hidden", false)
      .eq("vendors.status", "approved")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.rpc("trending", { p_limit: 12 }),
  ]);
  if (v.error) fail("les boutiques", v.error);
  if (p.error) fail("les produits", p.error);
  if (t.error) fail("les tendances", t.error);
  return {
    vendors: v.data.map(toVendor),
    products: p.data.map((r) => toProduct(r, at)),
    trending: (t.data as Row[]).map((r) => ({ productId: r.product_id as string, contacts: Number(r.contacts) })),
    at,
  };
}

export const getVendors = cache(async (): Promise<Vendor[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("vendors").select(VENDOR_COLS).eq("status", "approved").order("created_at");
  if (error) fail("les boutiques", error);
  return data.map(toVendor);
});

export const getProducts = cache(async (): Promise<Product[]> => {
  const supabase = await createClient();
  const now = await requestNow();
  const { data, error } = await supabase
    .from("products")
    .select(`${PRODUCT_COLS}, vendors!inner(status)`)
    .eq("hidden", false)
    .eq("vendors.status", "approved")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) fail("les produits", error);
  return data.map((r) => toProduct(r, now));
});

export async function getTrending(limit = 12): Promise<{ productId: string; contacts: number }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("trending", { p_limit: limit });
  if (error) fail("les tendances", error);
  return (data as Row[]).map((r) => ({ productId: r.product_id as string, contacts: Number(r.contacts) }));
}

export async function getProduct(id: string): Promise<{ product: Product; vendor: Vendor } | null> {
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("products").select(`${PRODUCT_COLS}, vendors(${VENDOR_COLS})`).eq("id", id).maybeSingle();
  if (error) fail("le produit", error);
  if (!data || !data.vendors) return null;
  return { product: toProduct(data, await requestNow()), vendor: toVendor(data.vendors as unknown as Row) };
}

export async function getVendorBySlug(slug: string): Promise<{ vendor: Vendor; products: Product[] } | null> {
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("vendors").select(VENDOR_COLS).eq("slug", slug).maybeSingle();
  if (error) fail("la boutique", error);
  if (!data) return null;
  const { data: rows, error: e2 } = await supabase
    .from("products")
    .select(PRODUCT_COLS)
    .eq("vendor_id", data.id)
    .order("created_at", { ascending: false });
  if (e2) fail("les produits de la boutique", e2);
  const now = await requestNow();
  return { vendor: toVendor(data), products: rows.map((r) => toProduct(r, now)) };
}

export type SearchParams = {
  q: string;
  cat: CategoryId | null;
  onlyLive: boolean;
  maxPrice: number | null;
  sort: "pertinence" | "prix_asc" | "prix_desc" | "recent";
  page: number;
};
export const PAGE_SIZE = 24;

export async function searchProducts(p: SearchParams): Promise<{ products: Product[]; hasMore: boolean }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("search_products", {
    q: p.q,
    cat: p.cat,
    only_live: p.onlyLive,
    max_price: p.maxPrice,
    sort: p.sort,
    lim: PAGE_SIZE + 1,
    off: (p.page - 1) * PAGE_SIZE,
  });
  if (error) fail("les résultats", error);
  const now = await requestNow();
  const rows = (data as Row[]).map((r) => toProduct(r, now));
  return { products: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE };
}

export async function getVendorsByIds(ids: string[]): Promise<Map<string, Vendor>> {
  const uniq = [...new Set(ids)].filter((x) => UUID.test(x));
  if (!uniq.length) return new Map();
  const supabase = await createClient();
  const { data, error } = await supabase.from("vendors").select(VENDOR_COLS).in("id", uniq);
  if (error) fail("les boutiques", error);
  return new Map(data.map((r) => [r.id as string, toVendor(r)]));
}

export async function getWishes(limit = 8): Promise<Wish[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wishes")
    .select("id, text, count")
    .order("count", { ascending: false })
    .order("last_at", { ascending: false })
    .limit(limit);
  if (error) fail("les demandes du campus", error);
  return data;
}

/* ───────────── Espace personnel ───────────── */

export async function getMyShop(viewer: Viewer) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vendors")
    .select(`${VENDOR_COLS}, status_reason`)
    .eq("owner_id", viewer.id)
    .neq("status", "closed")
    .maybeSingle();
  if (error) fail("ta boutique", error);
  if (!data) return null;
  const [{ data: rows, error: e2 }, { data: stats, error: e3 }] = await Promise.all([
    supabase.from("products").select(`${PRODUCT_COLS}, hidden_reason`).eq("vendor_id", data.id).order("created_at", { ascending: false }),
    supabase.rpc("my_stats"),
  ]);
  if (e2) fail("tes produits", e2);
  if (e3) fail("tes chiffres", e3);
  const now = await requestNow();
  const byId = new Map((stats as Row[]).map((s) => [s.product_id as string, { views: Number(s.views_7d), contacts: Number(s.contacts_7d) }]));
  return {
    vendor: toVendor(data),
    statusReason: (data.status_reason as string | null) ?? null,
    products: rows.map((r) => ({ ...toProduct(r, now), hiddenReason: (r.hidden_reason as string | null) ?? null, week: byId.get(r.id as string) ?? { views: 0, contacts: 0 } })),
  };
}

export async function getMyFollowsAndAlerts(viewer: Viewer | null) {
  if (!viewer) return { follows: new Set<string>(), alerts: new Set<string>() };
  const supabase = await createClient();
  const [f, a] = await Promise.all([
    supabase.from("follows").select("vendor_id").eq("user_id", viewer.id),
    supabase.from("alerts").select("product_id").eq("user_id", viewer.id),
  ]);
  if (f.error) fail("tes abonnements", f.error);
  if (a.error) fail("tes alertes", a.error);
  return { follows: new Set(f.data.map((x) => x.vendor_id as string)), alerts: new Set(a.data.map((x) => x.product_id as string)) };
}

export async function getNotifications(viewer: Viewer): Promise<Notification[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("id, product_id, kind, message, created_at, read_at")
    .eq("user_id", viewer.id)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) fail("tes notifications", error);
  return data.map((n) => ({
    id: n.id,
    productId: n.product_id,
    kind: n.kind,
    message: n.message,
    createdAt: n.created_at,
    read: Boolean(n.read_at),
  }));
}

export async function getUnreadCount(viewer: Viewer | null): Promise<number> {
  if (!viewer) return 0;
  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", viewer.id)
    .is("read_at", null);
  return count ?? 0;
}

export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  const uniq = [...new Set(ids)].filter((x) => UUID.test(x));
  if (!uniq.length) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.from("products").select(PRODUCT_COLS).in("id", uniq);
  if (error) fail("les produits", error);
  const now = await requestNow();
  return data.map((r) => toProduct(r, now));
}
