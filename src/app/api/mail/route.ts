import { mail, type MailJob } from "@/lib/mail";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
const RESEND = process.env.RESEND_API_KEY?.trim();
/** Ex. « ESP Market <commandes@mon-domaine.com> » : il faut un nom de domaine à soi. */
const FROM = process.env.MAIL_FROM?.trim();

/** La base donne un ticket à usage unique. Sans ticket valable, il ne se passe rien. */
export async function POST(req: Request) {
  const none = new Response(null, { status: 204 });
  if (!URL_ || !KEY || !RESEND || !FROM) return none;
  const { ticket } = await req.json().catch(() => ({ ticket: null }));
  if (typeof ticket !== "string" || !/^[0-9a-f-]{36}$/.test(ticket)) return none;
  try {
    const r = await fetch(`${URL_}/rest/v1/rpc/take_mail`, {
      method: "POST",
      headers: { apikey: KEY, "content-type": "application/json" },
      body: JSON.stringify({ p_ticket: ticket }),
      signal: AbortSignal.timeout(8000),
    });
    const job: MailJob | null = r.ok && r.status !== 204 ? await r.json() : null;
    if (!job) return none;
    const sent = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${RESEND}`, "content-type": "application/json", "idempotency-key": ticket },
      body: JSON.stringify({ from: FROM, ...mail(job, (p) => (p.startsWith("http") ? p : `${URL_}/storage/v1/object/public/photos/${p}`)) }),
      signal: AbortSignal.timeout(8000),
    });
    // Jamais l'adresse ni le contenu dans le journal.
    if (!sent.ok) console.error("[mail]", sent.status);
  } catch {
    console.error("[mail] réseau");
  }
  return none;
}
