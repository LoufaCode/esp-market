import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** Les pages publiques s'indexent ; les espaces personnels jamais (rien d'étudiant ne doit sortir dans Google). */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/compte", "/commandes", "/messages", "/vendeur", "/suivis", "/connexion", "/avis", "/whatsapp", "/api/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
