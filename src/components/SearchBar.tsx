"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SearchBar({ initial = "" }: { initial?: string }) {
  const [q, setQ] = useState(initial);
  const router = useRouter();
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) router.push(`/recherche?q=${encodeURIComponent(q.trim())}`);
      }}
      className="flex h-11 w-full overflow-hidden rounded-[10px] bg-page ring-select focus-within:ring-2"
    >
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Chercher un produit ou une boutique"
        aria-label="Chercher"
        className="min-w-0 flex-1 bg-transparent px-4 text-[15px] outline-none"
      />
      <button type="submit" aria-label="Rechercher" className="grid w-13 place-items-center bg-madd text-navy hover:bg-[#ff8138]">
        <Search size={20} strokeWidth={2.5} />
      </button>
    </form>
  );
}
