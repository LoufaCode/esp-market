import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/data";
import { formatPrice } from "@/lib/catalog";
import { setProductHidden } from "@/app/actions/admin";
import { AdminButton } from "../AdminButton";
import { AdminFrame, fmtDate } from "../Frame";

export const metadata = { title: "Annonces" };

export default function Listings({ searchParams }: PageProps<"/admin/annonces">) {
  return (
    <AdminFrame title="Annonces" intro="Dernières annonces publiées. Masquer une annonce la retire du site ; le vendeur voit le motif.">
      <Body searchParams={searchParams} />
    </AdminFrame>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/admin/annonces">["searchParams"] }) {
  await requireAdmin();
  const hiddenOnly = (await searchParams).filtre === "masquees";
  const supabase = await createClient();
  let q = supabase.from("products").select("id, name, price, hidden, hidden_reason, is_demo, created_at, vendors(shop_name)").order("created_at", { ascending: false }).limit(150);
  if (hiddenOnly) q = q.eq("hidden", true);
  const { data, error } = await q;
  if (error) throw new Error("Impossible de charger les annonces.");
  return (
    <>
      <p className="text-sm">
        <Link href={hiddenOnly ? "/admin/annonces" : "/admin/annonces?filtre=masquees"} className="underline">
          {hiddenOnly ? "Toutes les annonces" : "Seulement les annonces masquées"}
        </Link>
      </p>
      <ul className="grid gap-2">
        {data.map((p) => (
          <li key={p.id} className="box flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <Link href={`/p/${p.id}`} className="font-medium underline" target="_blank">
                {p.name}
              </Link>{" "}
              <span className="text-sm text-ink-soft">
                · {formatPrice(p.price)} · {(p.vendors as unknown as { shop_name: string } | null)?.shop_name} · {fmtDate(p.created_at)}
                {p.is_demo ? " · démo" : ""}
              </span>
              {p.hidden && <p className="text-xs text-bad">Masquée{p.hidden_reason ? ` : ${p.hidden_reason}` : ""}</p>}
            </div>
            {p.hidden ? (
              <AdminButton label="Rendre visible" run={setProductHidden.bind(null, p.id, false)} />
            ) : (
              <AdminButton label="Masquer" tone="danger" askReason="Motif affiché au vendeur :" run={setProductHidden.bind(null, p.id, true)} />
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
