import type { MetadataRoute } from "next";

/** Pour ajouter le site à l'écran d'accueil (obligatoire sur iPhone pour les notifications). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ESP Market",
    short_name: "ESP Market",
    description: "Le marché des étudiants de l'ESP",
    lang: "fr",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
