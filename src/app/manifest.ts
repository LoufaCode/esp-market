import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ESP Market",
    short_name: "ESP Market",
    description: "Tout le campus dans une poche : ce que vendent les étudiants de l'ESP.",
    lang: "fr",
    start_url: "/",
    display: "standalone",
    background_color: "#EEF0F4",
    theme_color: "#0F1A3C",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
