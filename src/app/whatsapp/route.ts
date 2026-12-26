import { connection } from "next/server";

/** L'adresse qu'on partage partout : si le lien du groupe change, elle reste la même. */
export async function GET(req: Request) {
  await connection();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  let link: unknown = null;
  try {
    if (url && key) {
      const r = await fetch(`${url}/rest/v1/rpc/group_link`, { method: "POST", headers: { apikey: key, "content-type": "application/json" }, body: "{}", cache: "no-store", signal: AbortSignal.timeout(6000) });
      link = r.ok ? await r.json() : null;
    } else if (process.env.NODE_ENV === "development") {
      const { callLocal } = await import("@/lib/local/db");
      link = await callLocal(null, "group_link", {});
    }
  } catch {
    console.error("[whatsapp] réseau");
  }
  const to = typeof link === "string" && link.startsWith("https://chat.whatsapp.com/") ? link : new URL("/avis", req.url).href;
  return new Response(null, { status: 307, headers: { location: to, "cache-control": "no-store", "x-robots-tag": "noindex" } });
}
