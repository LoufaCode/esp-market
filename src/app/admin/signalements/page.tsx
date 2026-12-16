import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/data";
import { REPORT_REASONS } from "@/lib/validation";
import { resolveReport, setProductHidden, setVendorStatus } from "@/app/actions/admin";
import { AdminButton } from "../AdminButton";
import { AdminFrame, fmtDate } from "../Frame";

export const metadata = { title: "Signalements" };

export default function Reports({ searchParams }: PageProps<"/admin/signalements">) {
  return (
    <AdminFrame title="Signalements" intro="Regarde l'annonce, décide (masquer, suspendre ou classer). La personne qui a signalé est prévenue, la décision est journalisée.">
      <Body searchParams={searchParams} />
    </AdminFrame>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/admin/signalements">["searchParams"] }) {
  await requireAdmin();
  const all = (await searchParams).tous === "1";
  const supabase = await createClient();
  let q = supabase
    .from("reports")
    .select("id, reason, details, status, resolution, created_at, product_id, vendor_id, products(name, hidden), vendors(shop_name, slug, status)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (!all) q = q.eq("status", "open");
  const { data, error } = await q;
  if (error) throw new Error("Impossible de charger les signalements.");
  return (
    <>
      <p className="text-sm">
        {all ? (
          <Link href="/admin/signalements" className="underline">
            Voir seulement les signalements ouverts
          </Link>
        ) : (
          <Link href="/admin/signalements?tous=1" className="underline">
            Voir aussi les signalements traités
          </Link>
        )}
      </p>
      {data.length === 0 ? (
        <p className="box p-5 text-sm text-ink-soft">Aucun signalement {all ? "" : "ouvert"}. Tout va bien.</p>
      ) : (
        <ul className="grid gap-3">
          {data.map((r) => {
            const product = r.products as unknown as { name: string; hidden: boolean } | null;
            const vendor = r.vendors as unknown as { shop_name: string; slug: string; status: string } | null;
            return (
              <li key={r.id} className="box grid gap-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{REPORT_REASONS[r.reason as keyof typeof REPORT_REASONS] ?? r.reason}</p>
                  <p className="text-xs text-ink-soft">
                    {fmtDate(r.created_at)} · {r.status === "open" ? "ouvert" : r.status === "resolved" ? "traité" : "classé"}
                  </p>
                </div>
                <p className="text-sm">
                  {product && r.product_id ? (
                    <>
                      Annonce :{" "}
                      <Link href={`/p/${r.product_id}`} className="font-medium underline" target="_blank">
                        {product.name}
                      </Link>
                      {product.hidden && " (masquée)"} ·{" "}
                    </>
                  ) : null}
                  {vendor && (
                    <>
                      Boutique :{" "}
                      <Link href={`/v/${vendor.slug}`} className="font-medium underline" target="_blank">
                        {vendor.shop_name}
                      </Link>{" "}
                      ({vendor.status})
                    </>
                  )}
                </p>
                {r.details && <p className="rounded-lg bg-page p-2 text-sm">« {r.details} »</p>}
                {r.resolution && <p className="text-xs text-ink-soft">Décision : {r.resolution}</p>}
                {r.status === "open" && (
                  <div className="flex flex-wrap gap-2">
                    {r.product_id && product && !product.hidden && (
                      <AdminButton label="Masquer l'annonce" tone="danger" askReason="Motif affiché au vendeur :" run={setProductHidden.bind(null, r.product_id, true)} />
                    )}
                    {r.vendor_id && vendor?.status !== "suspended" && (
                      <AdminButton label="Suspendre la boutique" tone="danger" askReason="Motif affiché au vendeur :" run={setVendorStatus.bind(null, r.vendor_id, "suspended")} />
                    )}
                    <AdminButton label="Marquer traité" tone="ok" askReason="Note (facultative) :" run={resolveReport.bind(null, r.id, "resolved")} />
                    <AdminButton label="Classer sans suite" askReason="Pourquoi (facultatif) :" run={resolveReport.bind(null, r.id, "dismissed")} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
