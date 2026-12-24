"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ImagePlus, Send, X } from "lucide-react";
import { UserError, chatPhoto, rpc, uploadChatPhoto } from "@/lib/backend";
import { ago, formatPrice } from "@/lib/catalog";
import { shrink } from "@/lib/image";
import { act, dropDraft, onMessage, openChat, refreshThreads, toast, useStore } from "@/lib/store";
import type { Conversation, Message, Thread } from "@/lib/types";
import { Gate } from "./Gate";
import { Jaay } from "./Jaay";
import { ProductImage } from "./ProductCard";
import { PushButton } from "./Push";

const WHY = "Connecte-toi pour lire tes messages.";
const time = (t: number) => new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Dakar" });
const day = (t: number) => new Date(t).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Dakar" });

/** Ouvre la discussion avec une boutique, ou autour d'une commande. */
export function ChatButton({ shop, order, product, text, className = "btn btn-ghost", children }: { shop?: string; order?: string; product?: string; text?: string; className?: string; children: React.ReactNode }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={className}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const id = await openChat({ shop, order, product, text });
        setBusy(false);
        if (id) router.push(`/messages/${id}`);
      }}
    >
      {children}
    </button>
  );
}

export function ThreadsPage() {
  return (
    <Gate why={WHY}>
      {() => (
        <div className="wrap max-w-3xl pt-5">
          <h1 className="text-2xl font-bold sm:text-3xl">Messages</h1>
          <PushButton className="mt-4" />
          <Threads />
        </div>
      )}
    </Gate>
  );
}

function Threads({ current }: { current?: string }) {
  const s = useStore();
  if (!s.threads.length)
    return (
      <div className="flex flex-col items-center py-12 text-center">
        <Jaay pose="telephone" className="w-24" />
        <p className="mt-5 text-lg font-bold">Pas encore de message.</p>
        <p className="mt-1 max-w-sm text-ink-soft">Sur un produit, touche « Poser une question » pour parler au vendeur.</p>
        <Link href="/recherche" className="btn btn-madd mt-5">
          Voir le catalogue
        </Link>
      </div>
    );
  return (
    <ul className="mt-3 divide-y divide-line">
      {s.threads.map((t) => (
        <li key={t.id}>
          <Link href={`/messages/${t.id}`} aria-current={t.id === current ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-page ${t.id === current ? "bg-page" : ""}`}>
            <Face thread={t} />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-3">
                <span className="truncate font-semibold">{t.name}</span>
                <span className="shrink-0 text-xs text-ink-soft">{t.lastAt && ago(t.lastAt, s.at)}</span>
              </span>
              <span className="flex items-center justify-between gap-3 text-sm">
                <span className={`truncate ${t.unread ? "font-semibold" : "text-ink-soft"}`}>
                  {t.last?.mine && "Toi : "}
                  {t.last?.body || (t.last?.photo ? "Photo" : "")}
                </span>
                {t.unread > 0 && <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-madd px-1.5 text-xs font-bold text-navy">{t.unread}</span>}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Face({ thread: t }: { thread: Thread }) {
  const s = useStore();
  const shop = s.vendors.find((v) => v.id === t.shopId);
  if (!t.selling && shop?.logo) return <ProductImage src={shop.logo} className="h-11 w-11 shrink-0 rounded-full" />;
  return (
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-navy text-lg font-bold text-white" aria-hidden="true">
      {t.name.charAt(0).toUpperCase()}
    </span>
  );
}

export function ConversationPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <Gate why={WHY}>
      {() => (
        <div className="wrap lg:grid lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-8">
          <aside className="sticky top-16 hidden max-h-[calc(100dvh-4rem)] self-start overflow-y-auto pt-5 lg:block">
            <h2 className="text-xl font-bold">Messages</h2>
            <Threads current={id} />
          </aside>
          <Room key={id} id={id} />
        </div>
      )}
    </Gate>
  );
}

function Room({ id }: { id: string }) {
  const s = useStore();
  const [c, setC] = useState<Conversation | null>(null);
  const [gone, setGone] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const top = useRef(0);

  const load = useCallback(async () => {
    try {
      setC(await rpc<Conversation>("read_thread", { p_thread: id }));
      void refreshThreads();
    } catch (e) {
      if (e instanceof UserError) setGone(true);
    }
  }, [id]);

  // Un signal arrive dès que l'autre écrit ou lit. La relecture régulière sert de filet si le signal se perd.
  useEffect(() => {
    const look = () => document.visibilityState === "visible" && void load();
    look();
    const off = onMessage(look);
    const timer = setInterval(look, 8000);
    document.addEventListener("visibilitychange", look);
    return () => {
      off();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, [load]);

  const last = c?.messages.at(-1)?.id ?? 0;
  useEffect(() => {
    if (last <= top.current) return;
    end.current?.scrollIntoView({ block: "end", behavior: top.current ? "smooth" : "auto" });
    top.current = last;
  }, [last]);

  if (gone)
    return (
      <div className="py-16 text-center">
        <p className="text-xl font-bold">Cette discussion n&apos;existe plus.</p>
        <Link href="/messages" className="btn btn-madd mt-5">
          Mes messages
        </Link>
      </div>
    );
  if (!c) return <div className="min-h-[70vh]" />;

  const shop = s.vendors.find((v) => v.id === c.shopId);
  const seen = c.messages.findLast((m) => m.mine && m.id <= c.seen)?.id;
  return (
    <section className="flex min-h-[calc(100dvh-4rem)] flex-col" aria-label={`Discussion avec ${c.name}`}>
      <header className="sticky top-[3.9rem] z-10 flex items-center gap-3 border-b border-line bg-paper py-3">
        <Link href="/messages" aria-label="Tous mes messages" className="-ml-2 p-2 lg:hidden">
          <ArrowLeft size={22} />
        </Link>
        <Face thread={c} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold">{!c.selling && shop ? <Link href={`/v/${shop.slug}`} className="hover:underline">{c.name}</Link> : c.name}</h1>
          <p className="truncate text-xs text-ink-soft">{c.selling ? "Client" : <ReplyTime minutes={shop?.reply} />}</p>
        </div>
        {!c.stopped && (
          <button
            className="shrink-0 text-xs text-ink-soft hover:underline"
            onClick={async () => {
              const why = prompt(`Que s'est-il passé ? La discussion s'arrête, et l'équipe d'ESP Market pourra la lire.`)?.trim().slice(0, 300);
              if (why && (await act("report_thread", { p_thread: id, p_why: why }, "Merci, on regarde ça."))) void load();
            }}
          >
            Signaler
          </button>
        )}
      </header>

      <div className="flex flex-1 flex-col justify-end py-4" role="log" aria-live="polite">
        {!c.messages.length && <p className="mx-auto max-w-xs pb-4 text-center text-sm text-ink-soft">Pose ta question. Paie seulement quand tu as le produit en main, et n&apos;envoie jamais de code reçu par SMS.</p>}
        {c.messages.map((m, i) => {
          const before = c.messages[i - 1];
          return (
            <div key={m.id}>
              {(!before || day(before.at) !== day(m.at)) && <p className="my-4 text-center text-xs text-ink-soft">{day(m.at)}</p>}
              <Bubble m={m} close={before?.mine === m.mine && m.at - before.at < 180_000} />
              {m.id === seen && !c.messages.slice(i + 1).some((x) => !x.mine) && <p className="mt-0.5 text-right text-xs text-ink-soft">Vu</p>}
            </div>
          );
        })}
      </div>
      {c.stopped ? <p className="mb-4 rounded-[14px] bg-page p-4 text-center text-sm">Cette discussion est arrêtée. L&apos;équipe d&apos;ESP Market regarde ce qui s&apos;est passé.</p> : <Composer id={id} userId={s.user!.id} onSent={load} />}
      <div ref={end} className="scroll-mb-4" />
    </section>
  );
}

function Bubble({ m, close }: { m: Message; close: boolean }) {
  const p = useStore().products.find((x) => x.id === m.productId);
  return (
    <div className={`flex ${m.mine ? "justify-end" : ""} ${close ? "mt-1" : "mt-3"}`}>
      <div className={`max-w-[80%] rounded-[18px] px-3.5 py-2 sm:max-w-[65%] ${m.mine ? "rounded-br-md bg-navy text-white" : "rounded-bl-md bg-page"}`}>
        {p && (
          <Link href={`/p/${p.id}`} className={`mb-2 flex items-center gap-2.5 rounded-xl p-1.5 text-sm ${m.mine ? "bg-white/12" : "bg-paper"}`}>
            <ProductImage src={p.images[0]} className="h-11 w-11 shrink-0 rounded-lg" />
            <span className="min-w-0">
              <span className="block truncate font-semibold">{p.name}</span>
              <span className="block">{formatPrice(p.price)}</span>
            </span>
          </Link>
        )}
        {m.image && <ChatPhoto path={m.image} />}
        {m.body && <p className="whitespace-pre-wrap break-words">{m.body}</p>}
        <time className={`block text-right text-[11px] ${m.mine ? "text-white/70" : "text-ink-soft"}`}>{time(m.at)}</time>
      </div>
    </div>
  );
}

/** Photo privée : seules les deux personnes de la discussion peuvent la lire. */
export function ChatPhoto({ path }: { path: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let on = true;
    void chatPhoto(path).then((u) => on && setSrc(u));
    return () => {
      on = false;
    };
  }, [path]);
  if (src === "") return <p className="text-sm italic">Photo introuvable</p>;
  return (
    <a href={src ?? undefined} target="_blank" rel="noreferrer" className="my-1 block h-56 w-56 max-w-full overflow-hidden rounded-xl bg-line">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="Photo envoyée" className="h-full w-full object-cover" />}
    </a>
  );
}

function Composer({ id, userId, onSent }: { id: string; userId: string; onSent: () => Promise<void> }) {
  const s = useStore();
  const draft = s.draft?.thread === id ? s.draft : null;
  const [text, setText] = useState(draft?.text ?? "");
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const p = s.products.find((x) => x.id === draft?.product);
  const drop = () => {
    if (photo) URL.revokeObjectURL(photo.url);
    setPhoto(null);
  };
  const send = async () => {
    if (busy || (!text.trim() && !photo)) return;
    setBusy(true);
    try {
      const image = photo && (await uploadChatPhoto(userId, photo.blob));
      await rpc("send_message", { p_thread: id, p_body: text, p_image: image, p_product: p?.id ?? null });
      setText("");
      drop();
      dropDraft();
      await onSent();
    } catch (e) {
      // Le texte reste dans la case : rien n'est perdu.
      toast(e instanceof UserError ? e.message : "Le message n'est pas parti. Vérifie ta connexion et réessaie.", true);
    }
    setBusy(false);
  };
  return (
    <form
      className="sticky bottom-0 border-t border-line bg-paper pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3"
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      {(p || photo) && (
        <div className="mb-2 flex gap-2">
          {p && (
            <Chip onDrop={dropDraft} label="Retirer le produit">
              <ProductImage src={p.images[0]} className="h-10 w-10 rounded-lg" />
              <span className="max-w-40 truncate text-sm font-medium">{p.name}</span>
            </Chip>
          )}
          {photo && (
            <Chip onDrop={drop} label="Retirer la photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.url} alt="Photo à envoyer" className="h-10 w-10 rounded-lg object-cover" />
            </Chip>
          )}
        </div>
      )}
      <div className="flex items-end gap-2">
        <label className="cursor-pointer rounded-xl p-2.5 text-ink-soft hover:bg-page focus-within:outline-2 focus-within:outline-navy">
          <ImagePlus size={22} aria-hidden="true" />
          <span className="sr-only">Ajouter une photo</span>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              try {
                const blob = await shrink(f);
                drop();
                setPhoto({ blob, url: URL.createObjectURL(blob) });
              } catch {
                toast("Cette photo ne s'ouvre pas. Essaie avec une autre.", true);
              }
            }}
          />
        </label>
        <textarea
          rows={1}
          className="field field-sizing-content max-h-36 min-h-11 flex-1 resize-none"
          aria-label="Ton message"
          placeholder="Ton message"
          maxLength={1000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            // Sur ordinateur, Entrée envoie. Sur téléphone, elle va à la ligne.
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(hover: hover)").matches) {
              e.preventDefault();
              void send();
            }
          }}
        />
        <button className="btn btn-madd h-11 w-11 shrink-0 !p-0" disabled={busy || (!text.trim() && !photo)} aria-label="Envoyer">
          <Send size={20} />
        </button>
      </div>
    </form>
  );
}

function Chip({ onDrop, label, children }: { onDrop: () => void; label: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2 rounded-xl bg-page p-1.5">
      {children}
      <button type="button" onClick={onDrop} aria-label={label} className="p-1 text-ink-soft hover:text-ink">
        <X size={16} />
      </button>
    </span>
  );
}

/** Calculé sur de vraies réponses, et seulement à partir de cinq. */
export function ReplyTime({ minutes }: { minutes?: number | null }) {
  if (!minutes) return null;
  const n = minutes <= 10 ? "en moins de 10 min" : minutes <= 60 ? "en moins d'une heure" : minutes <= 240 ? "en quelques heures" : minutes <= 1440 ? "dans la journée" : "en plus d'un jour";
  return <>Répond en général {n}</>;
}
