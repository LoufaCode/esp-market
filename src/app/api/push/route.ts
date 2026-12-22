import webpush from "web-push";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
const PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
const PRIVATE = process.env.VAPID_PRIVATE_KEY?.trim();

type Job = { title: string; href: string; subs: webpush.PushSubscription[] } | null;

async function db<T>(fn: string, args: object): Promise<T | null> {
  const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: KEY!, "content-type": "application/json" }, body: JSON.stringify(args), signal: AbortSignal.timeout(8000) });
  return r.ok && r.status !== 204 ? r.json() : null;
}

/** La base donne un ticket à usage unique. Sans ticket valable, il ne se passe rien. */
export async function POST(req: Request) {
  const none = new Response(null, { status: 204 });
  if (!URL_ || !KEY || !PUBLIC || !PRIVATE) return none;
  const { ticket } = await req.json().catch(() => ({ ticket: null }));
  if (typeof ticket !== "string" || !/^[0-9a-f-]{36}$/.test(ticket)) return none;
  const job = await db<Job>("take_push", { p_ticket: ticket });
  if (!job) return none;
  webpush.setVapidDetails("https://esp-market.vercel.app", PUBLIC, PRIVATE);
  const body = JSON.stringify({ title: job.title, href: job.href });
  await Promise.all(
    job.subs.map((s) =>
      webpush.sendNotification(s, body, { TTL: 86400, urgency: "high", timeout: 8000 }).catch(async (e: { statusCode?: number }) => {
        // L'appareil n'existe plus : on l'oublie.
        if (e.statusCode === 404 || e.statusCode === 410) await db("forget_push", { p_endpoint: s.endpoint });
        else console.error("[push]", e.statusCode ?? "réseau");
      }),
    ),
  );
  return none;
}
