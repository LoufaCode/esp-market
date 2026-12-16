"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export function SearchBar() {
  const params = useSearchParams();
  const path = usePathname();
  const current = path.startsWith("/recherche") ? (params.get("q") ?? "") : "";
  return <SearchForm key={current} initial={current} />;
}

export function SearchForm({ initial }: { initial: string }) {
  const [q, setQ] = useState(initial);
  const router = useRouter();
  return (
    <form
      role="search"
      action="/recherche"
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) router.push(`/recherche?q=${encodeURIComponent(q.trim())}`);
      }}
      className="flex h-11 w-full overflow-hidden rounded-xl bg-white ring-2 ring-transparent focus-within:ring-madd"
    >
      <label htmlFor="site-search" className="sr-only">
        Chercher un produit ou une boutique
      </label>
      <input
        id="site-search"
        name="q"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Madd, impression, chargeur…"
        className="min-w-0 flex-1 bg-transparent px-4 text-[15px] text-ink outline-none"
      />
      <button type="submit" aria-label="Rechercher" className="grid w-14 place-items-center bg-madd-strong text-white hover:bg-madd-dark">
        <Search size={20} strokeWidth={2.5} aria-hidden="true" />
      </button>
    </form>
  );
}
