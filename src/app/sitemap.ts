import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/server-catalog";
import { SITE_URL } from "@/lib/site";

/** Pages publiques, plus chaque boutique validée et chaque produit visible (le catalogue public ne contient que ceux-là). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const c = await getCatalog();
  const pages = ["", "/recherche", "/aide", "/regles", "/conditions", "/confidentialite", "/mentions-legales"];
  return [
    ...pages.map((p) => ({ url: `${SITE_URL}${p}` })),
    ...c.vendors.map((v) => ({ url: `${SITE_URL}/v/${v.slug}` })),
    ...c.products.map((p) => ({ url: `${SITE_URL}/p/${p.id}` })),
  ];
}
