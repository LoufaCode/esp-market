import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, "") ?? "";
const dev = process.env.NODE_ENV === "development";
// Même si quelqu'un glissait du code dans une page, il ne pourrait envoyer les données nulle part ailleurs.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // Photos des rayons : src/lib/photos.ts. Même règle en développement, pour voir tout de suite une image bloquée.
  `img-src 'self' data: blob: ${supabase} https://images.pexels.com https://upload.wikimedia.org https://thumb.wikimedia.org`,
  "font-src 'self' data:",
  `connect-src 'self' ${supabase} ${supabase.replace("https:", "wss:")}${dev ? " ws:" : ""}`,
  // Vidéos des produits (src/lib/video.ts), chargées seulement au clic.
  "frame-src https://www.tiktok.com https://www.youtube-nocookie.com https://www.instagram.com",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // L'adresse de contact affichée est celle qui envoie les mails, sauf réglage à part. Jamais le mot de passe.
  env: { CONTACT_EMAIL: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? process.env.GMAIL_USER ?? "" },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Personne ne peut afficher le site dans une fausse page pour voler des clics.
          { key: "Content-Security-Policy", value: csp },
          { key: "Strict-Transport-Security", value: "max-age=63072000" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        ],
      },
    ];
  },
  // Polices et mascotte des images d'aperçu (src/lib/og.tsx).
  outputFileTracingIncludes: { "/apercu/**": ["./assets/og/*"] },
  cacheComponents: true,
  partialPrefetching: true,
  // Base locale de développement (jamais chargée en ligne)
  serverExternalPackages: ["@electric-sql/pglite"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
