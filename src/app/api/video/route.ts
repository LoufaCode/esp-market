import { parseVideo, shortTikTok } from "@/lib/video";

/** Déplie une adresse courte TikTok. L'adresse appelée est reconstruite par nous : on ne visite rien d'autre que TikTok. */
export async function GET(req: Request) {
  let next = shortTikTok((new URL(req.url).searchParams.get("u") ?? "").slice(0, 300));
  for (let i = 0; next && i < 3; i++) {
    try {
      const r = await fetch(next, { redirect: "manual", signal: AbortSignal.timeout(5000), headers: { "user-agent": "Mozilla/5.0" } });
      const to = r.headers.get("location");
      const v = parseVideo(to);
      if (v) return Response.json({ url: v.url }, { headers: { "cache-control": "public, s-maxage=86400" } });
      next = to ? shortTikTok(to) : null;
    } catch {
      break;
    }
  }
  return Response.json({ url: null }, { status: 404 });
}
