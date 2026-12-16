import Link from "next/link";
import { Suspense } from "react";
import { Heart, Shield, Store, UserRound } from "lucide-react";
import { getUnreadCount, getViewer } from "@/lib/data";
import { DEMO_BANNER } from "@/lib/env";
import { Logo } from "./Logo";
import { SearchBar, SearchForm } from "./SearchBar";
import { BottomNavLinks, CatStrip, CatStripShell, HeaderScroll } from "./ChromeClient";

/** En-tête : la structure s'affiche tout de suite ; seuls les liens du compte attendent la session. */
export function Header() {
  return (
    <header className="site-header sticky top-0 z-40">
      <HeaderScroll />
      <div className="relative z-10 bg-navy text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
          <Link href="/" className="shrink-0">
            <Logo size={32} light />
            <span className="sr-only">, accueil</span>
          </Link>
          <div className="order-last w-full md:order-none md:w-auto md:flex-1">
            <Suspense fallback={<SearchForm initial="" />}>
              <SearchBar />
            </Suspense>
          </div>
          <nav aria-label="Compte" className="ml-auto flex items-center gap-1 text-sm md:ml-0">
            <Suspense fallback={<AccountLinks admin={false} signedIn={false} unread={0} />}>
              <AccountNav />
            </Suspense>
          </nav>
        </div>
      </div>
      <Suspense fallback={<CatStripShell />}>
        <CatStrip />
      </Suspense>
    </header>
  );
}

async function AccountNav() {
  const viewer = await getViewer();
  const unread = await getUnreadCount(viewer);
  return <AccountLinks admin={viewer?.role === "admin"} signedIn={!!viewer} unread={unread} />;
}

function AccountLinks({ admin, signedIn, unread }: { admin: boolean; signedIn: boolean; unread: number }) {
  return (
    <>
      {admin && (
        <Link href="/admin" className="flex min-h-11 items-center gap-2 rounded-lg px-3 hover:bg-white/10">
          <Shield size={20} aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Admin</span>
        </Link>
      )}
      <Link href="/suivis" className="relative flex min-h-11 items-center gap-2 rounded-lg px-3 hover:bg-white/10">
        <Heart size={20} aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">Mes suivis</span>
        {unread > 0 && (
          <span className="absolute left-6 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-madd-strong px-1 text-[10px] font-bold">
            {unread}
            <span className="sr-only"> notifications non lues</span>
          </span>
        )}
      </Link>
      <Link href="/vendeur" className="flex min-h-11 items-center gap-2 rounded-lg px-3 hover:bg-white/10">
        <Store size={20} aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">Vendre</span>
      </Link>
      <Link href={signedIn ? "/compte" : "/connexion"} className="flex min-h-11 items-center gap-2 rounded-lg px-3 hover:bg-white/10">
        <UserRound size={20} aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">{signedIn ? "Mon compte" : "Connexion"}</span>
      </Link>
    </>
  );
}

export async function BottomNav() {
  const unread = await getUnreadCount(await getViewer());
  return <BottomNavLinks unread={unread} />;
}

export function DemoBanner() {
  if (!DEMO_BANNER) return null;
  return (
    <p className="bg-[#fff4d6] px-4 py-2 text-center text-xs text-[#5c3d00] sm:text-sm">
      <strong>Version de démonstration.</strong> Les boutiques marquées « Démo » sont fictives : leurs numéros ne mènent à personne.
    </p>
  );
}

export function Footer() {
  return (
    <footer className="mt-12 bg-navy pb-24 text-sm text-white/75 sm:pb-0">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:grid-cols-[1fr_auto] sm:items-start">
        <div className="grid gap-2">
          <Logo size={26} light />
          <p>Tout le campus dans une poche.</p>
          <p className="max-w-md text-xs text-white/60">
            Projet étudiant né au hackathon PolyHack. Il n&apos;est pas un service officiel de l&apos;École Supérieure Polytechnique. Les ventes se font
            directement entre étudiants, paiement en main propre.
          </p>
        </div>
        <nav aria-label="Pied de page" className="grid grid-cols-2 gap-x-6 gap-y-1 sm:flex sm:flex-wrap sm:justify-end">
          {[
            ["/vendeur", "Vendre sur ESP Market"],
            ["/conditions", "Conditions d'utilisation"],
            ["/confidentialite", "Confidentialité"],
            ["/mentions-legales", "Mentions légales"],
            ["/credits", "Crédits photos"],
          ].map(([href, label]) => (
            <Link key={href} href={href} className="link-draw inline-flex min-h-11 items-center hover:text-white">
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
