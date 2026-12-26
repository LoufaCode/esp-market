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
  const { shop, chat } = useStore();
  if (/^\/messages\/./.test(path)) return null;
  // Pas là où Jaay est déjà présent : une fois par écran.
  const invite = !shop && path !== "/" && !/^\/(vendeur|admin|connexion|commandes|suivis|messages)/.test(path);
  const columns: [string, [string, string][]][] = [
    ["Acheter", [["/recherche?dispo=1", "Dispo maintenant"], ...CATEGORIES.slice(0, 4).map((c): [string, string] => [`/recherche?cat=${c.id}`, c.label]), ["/recherche", "Tout le catalogue"]]],
    ["Vendre", [["/vendeur", shop ? "Ma boutique" : "Ouvrir ma boutique"], ["/regles", "Règles des vendeurs"]]],
    ["Mon espace", [["/commandes", "Mes commandes"], ["/suivis", "Mes suivis"], ...(chat ? [["/messages", "Mes messages"] as [string, string]] : []), ["/compte", "Mon compte"]]],
    ["Besoin d'aide", [["/aide", "Comment ça marche"], ["/aide#probleme", "Un problème avec une commande"], ["/avis", "Nous écrire"], ["/avis#partenariat", "Partenariats"]]],
  ];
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
      <div className="wrap grid grid-cols-2 gap-x-6 gap-y-9 py-11 md:grid-cols-4">
        {columns.map(([title, links]) => (
          <nav key={title} aria-label={title}>
            <p className="text-base font-bold">{title}</p>
            <ul className="mt-2">
              {links.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="block py-1.5 text-white/75 hover:text-white hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/15">
        <div className="wrap flex flex-col gap-5 py-7 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-2">
            <Link href="/" aria-label="ESP Market, accueil" className="self-start">
              <Logo size={30} light />
            </Link>
            <p className="max-w-sm text-xs text-white/70">Projet d&apos;étudiants, indépendant de l&apos;École supérieure polytechnique. Tu paies directement le vendeur, sans commission.</p>
            <a href="/whatsapp" target="_blank" rel="noreferrer" className="flex items-center gap-2 self-start py-1 font-semibold hover:underline">
              <span className="text-[#25d366]">
                <WhatsAppIcon size={24} />
              </span>
              Rejoindre le groupe WhatsApp
            </a>
            {EDITOR.phone && (
              <a href={teamChat("Salut ! ")} target="_blank" rel="noreferrer" className="self-start py-1 hover:underline">
                WhatsApp de l&apos;équipe : <b className="whitespace-nowrap">{EDITOR.phone}</b>
              </a>
            )}
            {EDITOR.email && (
              <a href={`mailto:${EDITOR.email}`} className="flex items-center gap-2 self-start py-1 hover:underline">
                <Mail size={18} aria-hidden /> {EDITOR.email}
              </a>
            )}
          </div>
          <nav aria-label="Informations légales" className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-white/75">
            {[
              ["/conditions", "Conditions d'utilisation"],
              ["/confidentialite", "Tes données"],
              ["/mentions-legales", "Mentions légales"],
              ["/credits", "Crédits photos"],
            ].map(([href, label]) => (
              <Link key={href} href={href} className="py-1 hover:text-white hover:underline">
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
