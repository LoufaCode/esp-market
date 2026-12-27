import { SITE_URL } from "@/lib/site";
import { newOrder, type WhatsAppJob } from "@/lib/whatsapp";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
const TOKEN = process.env.WHATSAPP_TOKEN?.trim();
const PHONE = process.env.WHATSAPP_PHONE_ID?.trim();

/** La base donne un ticket à usage unique. Sans ticket valable, il ne se passe rien. */
export async function POST(req: Request) {
  const none = new Response(null, { status: 204 });
  if (!URL_ || !KEY || !TOKEN || !PHONE || !/^\d+$/.test(PHONE)) return none;
  const { ticket } = await req.json().catch(() => ({ ticket: null }));
  if (typeof ticket !== "string" || !/^[0-9a-f-]{36}$/.test(ticket)) return none;
  try {
    const r = await fetch(`${URL_}/rest/v1/rpc/take_whatsapp`, {
      method: "POST",
      headers: { apikey: KEY, "content-type": "application/json" },
      body: JSON.stringify({ p_ticket: ticket }),
      signal: AbortSignal.timeout(8000),
    });
    const job: WhatsAppJob | null = r.ok && r.status !== 204 ? await r.json() : null;
    if (!job) return none;
    const sent = await fetch(`https://graph.facebook.com/v27.0/${PHONE}/messages`, {
      method: "POST",
      headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" },
      body: JSON.stringify(newOrder(job, `${SITE_URL}/bot/commande.jpg`)),
      signal: AbortSignal.timeout(8000),
    });
    if (!sent.ok) {
      const code = (await sent.json().catch(() => null))?.error?.code;
      // Le code d'erreur de Meta seulement : jamais le numéro ni la clé.
      console.error("[whatsapp]", sent.status, typeof code === "number" ? code : "");
    }
  } catch {
    console.error("[whatsapp] réseau");
  }
  return none;
}
