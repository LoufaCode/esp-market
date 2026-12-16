import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/data";
import { setVendorStatus } from "@/app/actions/admin";
import { AdminButton } from "../AdminButton";
import { AdminFrame, fmtDate } from "../Frame";

export const metadata = { title: "Boutiques" };

const LABEL: Record<string, string> = { pending: "En attente", approved: "Validée", suspended: "Suspendue", closed: "Fermée" };

export default function Shops({ searchParams }: PageProps<"/admin/boutiques">) {
  return (
    <AdminFrame title="Boutiques" intro="Valide les nouvelles boutiques, suspends en cas d'abus (avec un motif, le vendeur est prévenu).">
      <Body searchParams={searchParams} />
    </AdminFrame>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/admin/boutiques">["searchParams"] }) {
  await requireAdmin();
  const f = String((await searchParams).filtre ?? "");
  const supabase = await createClient();
  let q = supabase
    .from("vendors")
    .select("id, slug, shop_name, first_name, promo, status, status_reason, is_demo, created_at, profiles!vendors_owner_id_fkey(email, esp_verified, verification_note)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (f in LABEL) q = q.eq("status", f);
  const { data, error } = await q;
  if (error) throw new Error("Impossible de charger les boutiques.");
  return (
    <>
      <nav className="flex flex-wrap gap-2 text-sm" aria-label="Filtrer">
        <Link href="/admin/boutiques" className={`rounded-lg px-3 py-2 ${!f ? "bg-navy text-white" : "bg-white"}`}>
          Toutes
        </Link>
        {Object.entries(LABEL).map(([k, v]) => (
          <Link key={k} href={`/admin/boutiques?filtre=${k}`} className={`rounded-lg px-3 py-2 ${f === k ? "bg-navy text-white" : "bg-white"}`}>
            {v}
          </Link>
        ))}
      </nav>
      <ul className="grid gap-2">
        {data.map((v) => {
          const owner = v.profiles as unknown as { email: string; esp_verified: boolean; verification_note: string | null } | null;
          return (
            <li key={v.id} className="box flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  <Link href={`/v/${v.slug}`} className="underline" target="_blank">
                    {v.shop_name}
                  </Link>{" "}
                  <span className="text-sm font-normal text-ink-soft">
                    · {LABEL[v.status]} {v.is_demo ? "· démo" : ""}
                  </span>
                </p>
                <p className="text-sm text-ink-soft">
                  {v.first_name} {v.promo && `· ${v.promo}`} · créée le {fmtDate(v.created_at)}
                </p>
                {owner && (
                  <p className="text-sm">
                    {owner.email} · {owner.esp_verified ? "étudiant vérifié" : "non vérifié"}
                    {owner.verification_note && <span className="text-ink-soft"> · « {owner.verification_note} »</span>}
                  </p>
                )}
                {v.status_reason && <p className="text-xs text-bad">Motif : {v.status_reason}</p>}
              </div>
              {v.status !== "closed" && (
                <div className="flex flex-wrap gap-2">
                  {v.status !== "approved" && <AdminButton label="Valider" tone="ok" run={setVendorStatus.bind(null, v.id, "approved")} />}
                  {v.status !== "suspended" && <AdminButton label="Suspendre" tone="danger" askReason="Motif affiché au vendeur :" run={setVendorStatus.bind(null, v.id, "suspended")} />}
                  {v.status === "approved" && <AdminButton label="Remettre en attente" run={setVendorStatus.bind(null, v.id, "pending")} />}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
