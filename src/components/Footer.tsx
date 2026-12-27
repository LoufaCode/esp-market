"use client";

import { Mail } from "lucide-react";
import Link from "next/link";
import { usePath } from "@/lib/path";
import { CATEGORIES } from "@/lib/catalog";
import { EDITOR, teamChat } from "@/lib/legal";
import { useStore } from "@/lib/store";
import { Jaay } from "./Jaay";
import { Logo } from "./Logo";
import { WhatsAppIcon } from "./icons";

export function Footer() {
  const path = usePath();
  const { shop, chat, products } = useStore();
  if (/^\/messages\/./.test(path)) return null;
  // Pas là où Jaay est déjà présent : une fois par écran.
  const invite = !shop && path !== "/" && !/^\/(vendeur|admin|connexion|commandes|suivis|messages)/.test(path);
  const stocked = CATEGORIES.filter((c) => products.some((p) => p.category === c.id)).slice(0, 4);
  const columns: [string, [string, string][]][] = [
    ["Explorer", [["/recherche", "Tout le catalogue"], ["/recherche?dispo=1", "Dispo maintenant"], ...stocked.map((c): [string, string] => [`/recherche?cat=${c.id}`, c.label])]],
    ["Entreprendre", [["/vendeur", shop ? "Ma boutique" : "Ouvrir ma boutique"], ["/regles", "Règles des vendeurs"], ["/avis#partenariat", "Partenariats"]]],
    ["Mon espace", [["/commandes", "Mes commandes"], ["/suivis", "Mes suivis"], ...(chat ? [["/messages", "Mes messages"] as [string, string]] : []), ["/compte", "Mon compte"]]],
    ["Aide", [["/aide", "Comment ça marche"], ["/aide#probleme", "Un problème avec une commande"], ["/avis", "Nous écrire"]]],
  ];
  const contact = "flex min-h-11 items-center gap-2 self-start hover:underline";
  return (
    <footer className="mt-20 bg-navy pb-20 text-sm text-white sm:pb-0">
      {invite && (
        <div className="bg-madd text-navy">
          <div className="wrap relative flex min-h-44 items-center">
            <div className="max-w-[62%] py-8 sm:max-w-none">
              <p className="display text-3xl sm:text-5xl">Et toi, tu vends quoi ?</p>
              <Link href="/vendeur" className="btn btn-navy mt-5">
                Ouvrir ma boutique
              </Link>
            </div>
            {/* Jaay est assis derrière le bord : seul le haut dépasse. */}
            <span className="absolute -top-10 bottom-0 right-2 w-32 overflow-hidden sm:right-10 sm:w-44 lg:right-24">
              <Jaay pose="coucou" className="w-full" />
            </span>
          </div>
        </div>
      )}
      <div className="wrap grid gap-x-10 gap-y-9 py-11 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,2.6fr)]">
        <div className="flex flex-col">
          <Link href="/" aria-label="ESP Market, accueil" className="self-start">
            <Logo size={40} light />
          </Link>
          <p className="mt-3 text-base font-semibold">Le marché des étudiants de l&apos;ESP</p>
          <p className="display mt-1 text-2xl text-madd">Jaay ak jënd ci ESP</p>
          <p className="mt-2 max-w-xs text-white/75">Tu commandes ici, tu paies directement le vendeur, sans commission.</p>
          <div className="mt-3 flex flex-col">
            <a href="/whatsapp" target="_blank" rel="noreferrer" className={`${contact} font-semibold`}>
              <span className="text-[#25d366]">
                <WhatsAppIcon size={24} />
              </span>
              Rejoindre le groupe WhatsApp
            </a>
            {EDITOR.phone && (
              <a href={teamChat("Salut ! ")} target="_blank" rel="noreferrer" className={contact}>
                WhatsApp de l&apos;équipe : <b className="whitespace-nowrap">{EDITOR.phone}</b>
              </a>
            )}
            {EDITOR.email && (
              <a href={`mailto:${EDITOR.email}`} className={contact}>
                <Mail size={18} aria-hidden /> {EDITOR.email}
              </a>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4">
          {columns.map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <h2 className="text-base font-bold">{title}</h2>
              <ul className="mt-1">
                {links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="flex min-h-11 items-center text-white/75 hover:text-white hover:underline md:min-h-9">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="border-t border-white/15">
        <div className="wrap flex flex-col gap-3 py-5 text-xs text-white/75 md:flex-row md:items-center md:justify-between">
          <p className="max-w-md">Projet étudiant indépendant, sans lien officiel avec l&apos;École supérieure polytechnique.</p>
          <nav aria-label="Informations légales" className="flex flex-wrap gap-x-5">
            {[
              ["/conditions", "Conditions d'utilisation"],
              ["/confidentialite", "Tes données"],
              ["/mentions-legales", "Mentions légales"],
              ["/credits", "Crédits photos"],
            ].map(([href, label]) => (
              <Link key={href} href={href} className="flex min-h-11 items-center hover:text-white hover:underline md:min-h-9">
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
