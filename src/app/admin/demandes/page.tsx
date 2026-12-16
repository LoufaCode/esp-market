import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/data";
import { setWishHidden } from "@/app/actions/admin";
import { AdminButton } from "../AdminButton";
import { AdminFrame } from "../Frame";

export const metadata = { title: "Demandes « Je cherche »" };

export default function Wishes() {
  return (
    <AdminFrame title="Demandes « Je cherche »" intro="Ce que le campus cherche. Masque les demandes déplacées ou hors sujet.">
      <Body />
    </AdminFrame>
  );
}

async function Body() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.from("wishes").select("id, text, count, hidden").order("last_at", { ascending: false }).limit(200);
  if (error) throw new Error("Impossible de charger les demandes.");
  if (!data.length) return <p className="box p-5 text-sm text-ink-soft">Aucune demande pour l&apos;instant.</p>;
  return (
    <ul className="grid gap-2">
      {data.map((w) => (
        <li key={w.id} className="box flex items-center justify-between gap-3 p-3">
          <span className={w.hidden ? "text-ink-soft line-through" : ""}>
            {w.text} <span className="text-sm text-ink-soft">· {w.count}</span>
          </span>
          {w.hidden ? <AdminButton label="Rendre visible" run={setWishHidden.bind(null, w.id, false)} /> : <AdminButton label="Masquer" tone="danger" run={setWishHidden.bind(null, w.id, true)} />}
        </li>
      ))}
    </ul>
  );
}
