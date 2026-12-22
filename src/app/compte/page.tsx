"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatPhone } from "@/lib/catalog";
import { removeAllPhotos, signOut } from "@/lib/backend";
import { act, refresh, useStore } from "@/lib/store";
import { turnOff } from "@/lib/push";
import { Gate } from "@/components/Gate";
import { PushButton } from "@/components/Push";

export default function AccountPage() {
  const router = useRouter();
  const s = useStore();
  const leave = async () => {
    await turnOff().catch(() => {});
    await signOut();
    await refresh();
    router.push("/");
  };
  return (
    <Gate why="Connecte-toi pour voir ton compte.">
      {(u) => (
        <div className="wrap max-w-xl pt-5">
          <h1 className="text-2xl font-bold sm:text-3xl">{u.name || "Mon compte"}</h1>
          <p className="mt-1 text-ink-soft">{u.phone ? `WhatsApp : ${formatPhone(u.phone)}` : "Ton numéro te sera demandé à ta première commande."}</p>
          {u.blocked && <p className="mt-4 rounded-[10px] bg-page p-3 text-bad">Ton compte est bloqué. Tu ne peux plus commander ni vendre.</p>}
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {[
              ["/commandes", "Mes commandes"],
              ...(s.chat ? [["/messages", "Mes messages"]] : []),
              ["/suivis", "Mes suivis"],
              ["/vendeur", s.shop ? "Ma boutique" : "Ouvrir une boutique"],
              ["/avis", "Donner mon avis sur le site"],
              ...(u.admin ? [["/admin", "Administration"]] : []),
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="block py-3.5 font-medium hover:underline">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <PushButton always className="mt-6 mr-2" />
          <button className="btn btn-ghost mt-6" onClick={leave}>
            Se déconnecter
          </button>
          <p className="mt-10 text-sm text-ink-soft">
            <button
              className="text-bad underline"
              onClick={async () => {
                if (!confirm("Supprimer ton compte pour toujours ? Ta boutique, tes photos, tes suivis et tes coordonnées seront effacés.")) return;
                if (await act("delete_account")) {
                  await removeAllPhotos(u.id).catch(() => {});
                  await leave();
                }
              }}
            >
              Supprimer mon compte
            </button>
          </p>
        </div>
      )}
    </Gate>
  );
}
