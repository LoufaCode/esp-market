import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";

/** Pages publiques indexables ; espaces personnels et administration exclus. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/vendeur", "/compte", "/admin", "/connexion", "/suivis", "/api/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
