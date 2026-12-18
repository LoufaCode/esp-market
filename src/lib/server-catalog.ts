import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cacheLife } from "next/cache";
import type { Catalog } from "./types";

/**
 * Catalogue public lu par le serveur et gardé une minute : la page arrive déjà remplie,
 * même avec une connexion lente. Le navigateur le rafraîchit ensuite.
 */
export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheLife("minutes");
  const at = Date.now();
  const empty = { vendors: [], products: [], wishes: [], at };
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (url && key) {
    const { data, error } = await createClient(url, key, { auth: { persistSession: false } }).rpc("catalog");
    if (error) console.error("[catalogue]", error.message);
    return error ? empty : { ...data, at };
  }
  if (process.env.NODE_ENV === "development") {
    const { callLocal } = await import("./local/db");
    return { ...((await callLocal(null, "catalog", {})) as Omit<Catalog, "at">), at };
  }
  return empty;
}
