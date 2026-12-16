import { SUPABASE_URL } from "./env";

/** Chemin en base → adresse affichable. Les photos de démo sont servies par le site lui-même. */
export function imageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("/demo/")) return path;
  return `${SUPABASE_URL}/storage/v1/object/public/products/${path}`;
}
