import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/data";
import { setUserRole, setUserStatus, setUserVerified } from "@/app/actions/admin";
import { AdminButton } from "../AdminButton";
import { AdminFrame, fmtDate } from "../Frame";

export const metadata = { title: "Comptes" };

export default function Accounts({ searchParams }: PageProps<"/admin/comptes">) {
  return (
    <AdminFrame title="Comptes" intro="Vérifie les étudiants sans adresse de l'école (via leur promo ou un délégué), suspends un compte en cas d'abus.">
      <Body searchParams={searchParams} />
    </AdminFrame>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/admin/comptes">["searchParams"] }) {
  const me = await requireAdmin();
  const f = String((await searchParams).filtre ?? "");
  const supabase = await createClient();
  let q = supabase
    .from("profiles")
    .select("id, email, role, status, esp_verified, verification_note, verification_requested_at, suspended_reason, created_at")
    .order("verification_requested_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(200);
  if (f === "a-verifier") q = q.not("verification_requested_at", "is", null).eq("esp_verified", false);
  if (f === "suspendus") q = q.eq("status", "suspended");
  const { data, error } = await q;
  if (error) throw new Error("Impossible de charger les comptes.");
  return (
    <>
      <nav className="flex flex-wrap gap-2 text-sm" aria-label="Filtrer">
        {[
          ["", "Tous"],
          ["a-verifier", "À vérifier"],
          ["suspendus", "Suspendus"],
        ].map(([k, v]) => (
          <Link key={k} href={k ? `/admin/comptes?filtre=${k}` : "/admin/comptes"} className={`rounded-lg px-3 py-2 ${f === k ? "bg-navy text-white" : "bg-white"}`}>
            {v}
          </Link>
        ))}
      </nav>
      <ul className="grid gap-2">
        {data.map((u) => (
          <li key={u.id} className="box flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
            <div className="min-w-0 flex-1">
              <p className="font-semibold break-all">{u.email}</p>
              <p className="text-sm text-ink-soft">
                {u.role === "admin" ? "Admin · " : ""}
                {u.esp_verified ? "Étudiant vérifié" : "Non vérifié"} · {u.status === "active" ? "actif" : "suspendu"} · inscrit le {fmtDate(u.created_at)}
              </p>
              {u.verification_note && !u.esp_verified && <p className="text-sm">Demande : « {u.verification_note} »</p>}
              {u.suspended_reason && <p className="text-xs text-bad">Motif : {u.suspended_reason}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              {!u.esp_verified ? (
                <AdminButton label="Vérifier l'étudiant" tone="ok" run={setUserVerified.bind(null, u.id, true)} />
              ) : (
                <AdminButton label="Retirer la vérification" run={setUserVerified.bind(null, u.id, false)} />
              )}
              {u.id !== me.id &&
                (u.status === "active" ? (
                  <AdminButton label="Suspendre" tone="danger" askReason="Motif affiché à la personne :" run={setUserStatus.bind(null, u.id, "suspended")} />
                ) : (
                  <AdminButton label="Réactiver" run={setUserStatus.bind(null, u.id, "active")} />
                ))}
              {u.id !== me.id &&
                (u.role === "admin" ? (
                  <AdminButton label="Retirer admin" run={setUserRole.bind(null, u.id, "user")} />
                ) : (
                  <AdminButton label="Nommer admin" confirmText={`Donner les droits d'administration à ${u.email} ?`} run={setUserRole.bind(null, u.id, "admin")} />
                ))}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
