import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getViewer, UUID } from "@/lib/data";
import { anonymousFingerprint } from "@/lib/server/fingerprint";
import { SITE_URL } from "@/lib/env";

/**
 * Vue d'une fiche ou clic sur « Contacter sur WhatsApp ». Dédupliqué par visiteur et par jour,
 * propriétaire exclu, débit limité : ces chiffres ne sont pas des ventes.
 */
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin && origin !== new URL(SITE_URL).origin && origin !== req.nextUrl.origin) {
    return new NextResponse(null, { status: 403 });
  }
  let body: { product?: unknown; kind?: unknown };
  try {
    body = JSON.parse(await req.text());
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const product = String(body.product ?? "");
  const kind = body.kind === "contact" ? "contact" : body.kind === "view" ? "view" : null;
  if (!UUID.test(product) || !kind) return new NextResponse(null, { status: 400 });
  const viewer = await getViewer();
  const fp = await anonymousFingerprint(true);
  const { error } = await createAdminClient().rpc("record_event", { p_product: product, p_kind: kind, p_viewer: fp, p_user: viewer?.id ?? null });
  if (error) console.error("[events]", error.message);
  return new NextResponse(null, { status: 204 });
}
