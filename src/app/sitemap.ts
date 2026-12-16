import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { SITE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/env";

/** Seulement les boutiques validées réelles et leurs produits visibles (jamais de données privées ni de démo). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");
  const base: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/recherche`, changeFrequency: "daily" },
    { url: `${SITE_URL}/conditions` },
    { url: `${SITE_URL}/confidentialite` },
  ];
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) return base;
  try {
    const db = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
    const { data: vendors } = await db.from("vendors").select("id, slug, updated_at").eq("status", "approved").eq("is_demo", false).limit(5000);
    const { data: products } = await db.from("products").select("id, updated_at").eq("hidden", false).eq("is_demo", false).limit(5000);
    return [
      ...base,
      ...(vendors ?? []).map((v) => ({ url: `${SITE_URL}/v/${v.slug}`, lastModified: v.updated_at })),
      ...(products ?? []).map((p) => ({ url: `${SITE_URL}/p/${p.id}`, lastModified: p.updated_at })),
    ];
  } catch {
    return base;
  }
}
