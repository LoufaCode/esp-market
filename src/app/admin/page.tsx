import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/data";
import { AdminFrame } from "./Frame";

export const metadata = { title: "Vue d'ensemble" };

export default function AdminHome() {
  return (
    <AdminFrame title="Vue d'ensemble" intro="Ce qui demande ton attention en premier, puis l'état de la plateforme.">
      <Body />
    </AdminFrame>
  );
}

async function Body() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_overview");
  if (error) throw new Error("Impossible de charger la vue d'ensemble.");
  const o = data as Record<string, number>;
  const todo = [
    { n: o.reports_open, label: "signalement(s) à traiter", href: "/admin/signalements" },
    { n: o.pending_verifications, label: "étudiant(s) à vérifier", href: "/admin/comptes?filtre=a-verifier" },
    { n: o.shops_pending, label: "boutique(s) en attente", href: "/admin/boutiques?filtre=pending" },
  ];
  const stats = [
    ["Comptes", o.users],
    ["Boutiques actives (hors démo)", o.shops_approved],
    ["Produits (hors démo)", o.products],
    ["Contacts WhatsApp (7 j)", o.contacts_7d],
    ["Demandes « Je cherche »", o.wishes],
    ["Comptes suspendus", o.suspended_users],
    ["Boutiques suspendues", o.shops_suspended],
    ["Annonces masquées", o.products_hidden],
  ] as const;
  return (
    <>
      <section className="grid gap-3 sm:grid-cols-3" aria-label="À faire">
        {todo.map((t) => (
          <Link key={t.href} href={t.href} className={`box p-5 hover:shadow-[var(--shadow-lift)] ${t.n > 0 ? "ring-2 ring-madd" : ""}`}>
            <p className="text-3xl font-bold">{t.n}</p>
            <p className="text-sm">{t.label}</p>
            <p className="mt-2 text-sm font-semibold text-madd-dark">{t.n > 0 ? "Traiter →" : "Rien à faire"}</p>
          </Link>
        ))}
      </section>
      <section className="box p-5" aria-labelledby="etat">
        <h2 id="etat" className="font-semibold">
          État de la plateforme
        </h2>
        <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map(([k, v]) => (
            <div key={k} className="rounded-xl bg-page p-3">
              <dt className="text-xs text-ink-soft">{k}</dt>
              <dd className="text-xl font-bold">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-ink-soft">Les contacts WhatsApp comptent des clics distincts par jour, pas des ventes confirmées.</p>
      </section>
    </>
  );
}
