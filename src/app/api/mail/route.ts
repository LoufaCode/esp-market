import nodemailer from "nodemailer";
import { EDITOR } from "@/lib/legal";
import { mail, type MailJob } from "@/lib/mail";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
const RESEND = process.env.RESEND_API_KEY?.trim();
/** Gratuit et sans nom de domaine : un compte Gmail réservé au site, avec un mot de passe d'application. */
const GMAIL = process.env.GMAIL_USER?.trim();
const GMAIL_PASS = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
/** Plus tard, avec Resend. Ex. « ESP Market <commandes@mon-domaine.com> » : il faut un nom de domaine à soi. */
const FROM = process.env.MAIL_FROM?.trim();

type Message = ReturnType<typeof mail>;

async function send(m: Message, ticket: string) {
  if (RESEND && FROM) {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${RESEND}`, "content-type": "application/json", "idempotency-key": ticket },
      body: JSON.stringify({ from: FROM, ...m }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) throw Object.assign(new Error(), { code: r.status });
    return;
  }
  const gmail = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: GMAIL, pass: GMAIL_PASS }, connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 8000 });
  await gmail.sendMail({ from: { name: "ESP Market", address: GMAIL! }, ...m });
}

/** La base donne un ticket à usage unique. Sans ticket valable, il ne se passe rien. */
export async function POST(req: Request) {
  const none = new Response(null, { status: 204 });
  if (!URL_ || !KEY || !((RESEND && FROM) || (GMAIL && GMAIL_PASS))) return none;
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
    await send(mail(job, (p) => (p.startsWith("http") ? p : `${URL_}/storage/v1/object/public/photos/${p}`), Date.now(), EDITOR), ticket);
  } catch (e) {
    // Jamais l'adresse ni le contenu dans le journal.
    console.error("[mail]", (e as { code?: string | number }).code ?? "réseau");
  }
  return none;
}
