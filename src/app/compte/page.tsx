"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bell, ChevronRight, ImagePlus, MessageCircle, Package, ShieldCheck } from "lucide-react";
import { UserError, removeAllPhotos, removePhotos, signOut, uploadPhoto } from "@/lib/backend";
import { formatPhone } from "@/lib/catalog";
import { face } from "@/lib/image";
import { act, refresh, toast, useStore } from "@/lib/store";
import { turnOff } from "@/lib/push";
import type { User } from "@/lib/types";
import { Avatar } from "@/components/Avatar";
import { Gate } from "@/components/Gate";
import { ShopLogo } from "@/components/ProductCard";
import { PushButton } from "@/components/Push";
import { Field } from "@/components/ShopForm";
import { ThemeButton } from "@/components/ThemeButton";

export default function AccountPage() {
  const router = useRouter();
  const s = useStore();
  const leave = async () => {
    await turnOff().catch(() => {});
    await signOut();
    await refresh();
    router.push("/");
  };
  const open = s.shopOrders.filter((o) => o.status === "sent").length;
  return (
    <Gate why="Connecte-toi pour voir ton compte.">
      {(u) => (
        <div className="wrap max-w-xl pt-5">
          <h1 className="text-2xl font-bold sm:text-3xl">Mon compte</h1>
          {u.blocked && <p className="mt-4 rounded-[10px] bg-page p-3 text-bad">Ton compte est bloqué. Tu ne peux plus commander ni vendre.</p>}

          <h2 className="mt-6 text-lg font-bold">Mon profil</h2>
          <p className="text-sm text-ink-soft">C&apos;est toi, quand tu achètes.</p>
          <Profile key={u.id} u={u} />
          <ul className="mt-2 divide-y divide-line border-b border-line">
            <Row href="/commandes" icon={<Package size={20} />}>
              Mes commandes
            </Row>
            {s.chat && (
              <Row href="/messages" icon={<MessageCircle size={20} />}>
                Mes messages
              </Row>
            )}
            <Row href="/suivis" icon={<Bell size={20} />}>
              Mes suivis
            </Row>
          </ul>

          <h2 className="mt-9 text-lg font-bold">Ma boutique</h2>
          <p className="text-sm text-ink-soft">{s.shop ? "C'est ce que tes clients voient, quand tu vends." : "Facultatif. Elle a son propre nom et son logo, à part de ton profil."}</p>
          <Link href="/vendeur" className="panel mt-3 flex items-center gap-4 p-4 hover:bg-page">
            {s.shop && <ShopLogo vendor={s.shop} size={52} />}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-bold">{s.shop ? s.shop.shopName : "Ouvrir ma boutique"}</span>
              <span className="text-sm text-ink-soft">{s.shop ? (open ? `${open} commande${open > 1 ? "s" : ""} à traiter` : "Mes produits et mes ventes") : "C'est gratuit."}</span>
            </span>
            <ChevronRight size={20} className="shrink-0 text-ink-soft" />
          </Link>

          <ul className="mt-9 divide-y divide-line border-y border-line">
            <li>
              <ThemeButton className="w-full py-3.5 font-medium" />
            </li>
            <Row href="/avis" icon={<MessageCircle size={20} />}>
              Écrire à l&apos;équipe
            </Row>
            {u.admin && (
              <Row href="/admin" icon={<ShieldCheck size={20} />}>
                Administration
              </Row>
            )}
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

function Row({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 py-3.5 font-medium hover:underline">
        <span className="text-ink-soft">{icon}</span>
        <span className="flex-1">{children}</span>
        <ChevronRight size={18} className="text-ink-soft" />
      </Link>
    </li>
  );
}

/** Photo, prénom et numéro : donnés une fois, puis repris à chaque commande. */
function Profile({ u }: { u: User }) {
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState(u.name);
  const [phone, setPhone] = useState(u.phone ? formatPhone(u.phone) : "");
  const [photo, setPhoto] = useState(u.photo ?? null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);

  const start = () => {
    setName(u.name);
    setPhone(u.phone ? formatPhone(u.phone) : "");
    setPhoto(u.photo ?? null);
    setBlob(null);
    setEdit(true);
  };
  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const b = await face(file);
      setBlob(b);
      setPhoto(URL.createObjectURL(b));
    } catch {
      toast("Cette image n'a pas pu être lue. Essaie avec une autre.", true);
    }
  };
  const save = async () => {
    setBusy(true);
    let sent = "";
    try {
      const path = blob ? (sent = await uploadPhoto(u.id, blob)) : photo;
      const old = u.photo;
      const ok = await act("save_profile", { p_name: name, p_phone: phone, p_photo: path }, "Profil enregistré");
      // Refusé : on retire la nouvelle photo. Accepté : on retire l'ancienne.
      if (!ok && sent) void removePhotos([sent]);
      if (ok && old && old !== path) void removePhotos([old]);
      if (ok) setEdit(false);
    } catch (e) {
      toast(e instanceof UserError ? e.message : "La photo n'est pas partie. Réessaie.", true);
    }
    setBusy(false);
  };

  if (!edit)
    return (
      <div className="panel mt-3 flex items-center gap-4 p-4">
        <Avatar name={u.name} photo={u.photo} size={64} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold">{u.name || "Ton prénom"}</p>
          <p className="text-sm text-ink-soft">{u.phone ? formatPhone(u.phone) : "Ajoute ton WhatsApp"}</p>
        </div>
        <button className="btn btn-ghost btn-sm shrink-0" onClick={start}>
          Modifier
        </button>
      </div>
    );
  return (
    <form
      className="panel mt-3 grid gap-4 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy) void save();
      }}
    >
      <div className="flex items-center gap-4">
        <Avatar name={name} photo={photo} size={76} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <label className="btn btn-ghost btn-sm cursor-pointer focus-within:outline-2">
            <ImagePlus size={16} /> {photo ? "Changer la photo" : "Ajouter une photo"}
            <input type="file" accept="image/*" className="sr-only" onChange={pick} />
          </label>
          {photo && (
            <button
              type="button"
              className="text-sm underline"
              onClick={() => {
                setPhoto(null);
                setBlob(null);
              }}
            >
              Retirer
            </button>
          )}
        </div>
      </div>
      <p className="text-sm text-ink-soft">La photo est facultative. Seul le vendeur à qui tu commandes ou écris la voit.</p>
      <Field label="Ton prénom">
        <input className="field" required minLength={2} maxLength={60} autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="Ton WhatsApp">
        <input className="field" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="77 123 45 67" />
      </Field>
      <div className="flex gap-2">
        <button className="btn btn-madd" disabled={busy}>
          {busy ? "Envoi…" : "Enregistrer"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setEdit(false)}>
          Annuler
        </button>
      </div>
    </form>
  );
}
