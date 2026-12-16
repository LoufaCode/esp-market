import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/data";
import { AdminFrame, fmtDate } from "../Frame";

export const metadata = { title: "Journal" };

const ACTIONS: Record<string, string> = {
  vendor_status: "Statut de boutique",
  product_hide: "Annonce masquée",
  product_show: "Annonce rétablie",
  user_update: "Compte modifié",
  report_resolved: "Signalement traité",
  report_dismissed: "Signalement classé",
  wish_hide: "Demande masquée",
  wish_show: "Demande rétablie",
  settings: "Paramètres modifiés",
};

export default function Journal() {
  return (
    <AdminFrame title="Journal des décisions" intro="Chaque décision d'administration est enregistrée automatiquement par la base (qui, quoi, quand, pourquoi). Il ne peut pas être modifié depuis le site.">
      <Body />
    </AdminFrame>
  );
}

async function Body() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.from("admin_actions").select("id, action, target_type, target_id, details, created_at, profiles(email)").order("created_at", { ascending: false }).limit(200);
  if (error) throw new Error("Impossible de charger le journal.");
  if (!data.length) return <p className="box p-5 text-sm text-ink-soft">Aucune décision pour l&apos;instant.</p>;
  return (
    <div className="box relative overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-line text-ink-soft">
          <tr>
            <th className="p-3 font-medium">Quand</th>
            <th className="p-3 font-medium">Qui</th>
            <th className="p-3 font-medium">Action</th>
            <th className="p-3 font-medium">Détails</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {data.map((a) => (
            <tr key={a.id}>
              <td className="whitespace-nowrap p-3">{fmtDate(a.created_at)}</td>
              <td className="p-3 break-all">{(a.profiles as unknown as { email: string } | null)?.email ?? "—"}</td>
              <td className="p-3">{ACTIONS[a.action] ?? a.action}</td>
              <td className="p-3 text-ink-soft">
                {a.target_type} {a.target_id.slice(0, 8)} {Object.keys(a.details ?? {}).length ? JSON.stringify(a.details) : ""}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
