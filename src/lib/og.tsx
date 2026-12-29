import "server-only";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { imageUrl } from "./backend";
import { formatPrice, inkOn, unitOf } from "./catalog";
import type { Product, Vendor } from "./types";

/**
 * Images d'aperçu des liens (WhatsApp, Instagram…), 1200 × 630.
 * JPEG léger : WhatsApp n'affiche pas les images trop lourdes.
 * Jamais de stock ni d'ouverture ici : WhatsApp garde l'image des jours.
 */
export const OG = { width: 1200, height: 630 };
const INK = "#1f1a2e";
const ORANGE = "#ff6b1a";

const asset = (name: string) => readFile(join(process.cwd(), "assets/og", name));
const uri = (type: string, b: Buffer) => `data:${type};base64,${b.toString("base64")}`;

/** Change quand le contenu change : WhatsApp va alors chercher la nouvelle image. */
const version = (...parts: unknown[]) => createHash("sha1").update(JSON.stringify(parts)).digest("hex").slice(0, 10);
export const productOg = (p: Product, v?: Vendor) => ({ url: `/apercu/p/${p.id}?v=${version(p.name, p.price, p.oldPrice, p.unit, p.images[0], v?.shopName)}`, ...OG, alt: p.name });
export const shopOg = (v: Vendor, photos: string[]) => ({ url: `/apercu/v/${v.slug}?v=${version(v.shopName, v.bio, v.logo, v.cover && [v.cover, "entière"], photos)}`, ...OG, alt: v.shopName });
export const shopPhotos = (products: Product[], id: string) => products.filter((p) => p.vendorId === id && p.images[0]).slice(0, 3).map((p) => p.images[0]);

/** Lit une photo du stockage (ou du site) et la recadre. Une autre adresse est refusée en ligne. */
async function photo(path: string | null | undefined, origin: string, w: number, h: number, whole = false) {
  if (!path) return null;
  try {
    const url = new URL(imageUrl(path), origin);
    const storage = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const ours = url.origin === origin || (storage && url.origin === new URL(storage).origin);
    if (!ours && process.env.NODE_ENV !== "development") return null;
    const r = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) return null;
    const file = Buffer.from(await r.arrayBuffer());
    if (whole) {
      // Bannière d'une boutique : l'image entière, posée sur elle-même en flou.
      const m = (await sharp(file).metadata()).autoOrient;
      const tall = m.width < m.height * 0.9;
      const top = await sharp(file).rotate().resize(tall ? Math.round((h * 9) / 8) : w, h, { fit: tall ? "cover" : "contain", background: "#0000" }).png().toBuffer();
      return uri("image/jpeg", await sharp(file).rotate().resize(w, h, { fit: "cover" }).flatten({ background: "#fff" }).blur(30).composite([{ input: top }]).jpeg({ quality: 85 }).toBuffer());
    }
    return uri("image/jpeg", await sharp(file).resize(w, h, { fit: "cover" }).flatten({ background: "#fff" }).jpeg({ quality: 85 }).toBuffer());
  } catch {
    return null;
  }
}

/** complete = false : une photo n'a pas répondu, on ne garde pas cette version longtemps. */
async function jpeg(node: React.ReactElement, complete: boolean) {
  const [title, text, bold] = await Promise.all(["fredoka-600.ttf", "dm-sans-500.ttf", "dm-sans-700.ttf"].map(asset));
  const png = new ImageResponse(node, {
    ...OG,
    fonts: [
      { name: "Fredoka", data: title, weight: 600 },
      { name: "DM Sans", data: text, weight: 500 },
      { name: "DM Sans", data: bold, weight: 700 },
    ],
  });
  const out = await sharp(Buffer.from(await png.arrayBuffer())).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(out), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": complete ? "public, max-age=86400, s-maxage=2592000" : "public, max-age=60" },
  });
}

function Bag({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="8 10 48 48">
      <path d="M22 25 C22 11 42 11 42 25" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <rect x="10" y="22" width="44" height="34" rx="10" fill={ORANGE} />
      <circle cx="22.5" cy="37" r="4" fill={INK} />
      <circle cx="41.5" cy="37" r="4" fill={INK} />
      <path d="M22.5 37 Q32 52 41.5 37" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function Brand({ size }: { size: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", fontFamily: "Fredoka", fontSize: size, letterSpacing: -0.5 }}>
      <Bag size={size * 1.25} />
      <span style={{ marginLeft: size * 0.25, color: INK }}>ESP</span>
      <span style={{ marginLeft: 2, color: ORANGE }}>market</span>
    </div>
  );
}

/** Bande du pantalon en tiaya de Jaay. */
function Stripe() {
  return (
    <div style={{ display: "flex", position: "absolute", left: 0, right: 0, bottom: 0, height: 18 }}>
      {Array.from({ length: 20 }, (_, i) => (
        <div key={i} style={{ flex: 1, background: ["#ff6b1a", "#0f1a3c", "#ffc233", "#2e8540", "#d63a2f"][i % 5] }} />
      ))}
    </div>
  );
}

const clamp = (n: number) => ({ display: "block", lineClamp: n }) as const;
const fit = (text: string, sizes: [number, number][], last: number) => sizes.find(([n]) => text.length <= n)?.[1] ?? last;
const plain = (s: string) => s.replace(/[\u202f\u00a0]/g, " ");

export async function productImage(p: Product, v: Vendor | undefined, origin: string) {
  const pic = await photo(p.images[0], origin, 630, 612);
  const jaay = pic ? null : uri("image/png", await asset("sac.png"));
  return jpeg(
    <div style={{ display: "flex", width: "100%", height: "100%", background: "#fff", position: "relative", fontFamily: "DM Sans", color: INK }}>
      <div style={{ display: "flex", width: 630, height: 612, background: "#fff3ea", alignItems: "flex-end", justifyContent: "center" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {pic ? <img src={pic} alt="" width={630} height={612} /> : <img src={jaay!} alt="" width={433} height={540} />}
      </div>
      <div style={{ display: "flex", flexDirection: "column", width: 570, height: 612, padding: "48px 44px 40px" }}>
        <Brand size={36} />
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center" }}>
          <div style={{ ...clamp(3), fontFamily: "Fredoka", fontSize: fit(p.name, [[16, 64], [32, 56]], 46), lineHeight: 1.08 }}>{p.name}</div>
          <div style={{ display: "flex", alignItems: "center", marginTop: 26 }}>
            <div style={{ display: "flex", background: ORANGE, color: INK, borderRadius: 18, padding: "10px 24px", fontWeight: 700, fontSize: 50 }}>{plain(formatPrice(p.price))}</div>
            {unitOf(p.unit) && <div style={{ fontSize: 30, marginLeft: 14 }}>{unitOf(p.unit)}</div>}
            {!unitOf(p.unit) && p.oldPrice && <div style={{ fontSize: 30, marginLeft: 18, color: "#6b6676", textDecoration: "line-through" }}>{plain(formatPrice(p.oldPrice))}</div>}
          </div>
        </div>
        {v && <div style={{ ...clamp(1), fontSize: 32, fontWeight: 700 }}>{v.shopName}</div>}
        <div style={{ fontSize: 26, marginTop: 4, color: "#55506a" }}>Tu paies directement le vendeur</div>
      </div>
      <Stripe />
    </div>,
    !p.images[0] || !!pic,
  );
}

export async function shopImage(v: Vendor, photos: string[], origin: string) {
  const wanted = v.cover ? [v.cover] : photos;
  const w = wanted.length === 1 ? 1200 : Math.floor((1200 - 8 * (wanted.length - 1)) / Math.max(1, wanted.length));
  const [logo, ...all] = await Promise.all([photo(v.logo, origin, 260, 260), ...wanted.map((x) => photo(x, origin, w, 340, !!v.cover))]);
  const pics = all.filter((x) => x !== null);
  const jaay = pics.length ? null : uri("image/png", await asset("coucou.png"));
  return jpeg(
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: "#fff", position: "relative", fontFamily: "DM Sans", color: INK }}>
      <div style={{ display: "flex", height: 340, width: 1200, background: jaay ? "#fff3ea" : "#fff", justifyContent: jaay ? "center" : "space-between" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {pics.map((src, i) => <img key={i} src={src} alt="" width={pics.length === wanted.length ? w : 1200 / pics.length} height={340} style={{ objectFit: "cover" }} />)}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {jaay && <img src={jaay} alt="" width={226} height={320} style={{ marginTop: 20 }} />}
      </div>
      <div style={{ display: "flex", position: "absolute", left: 56, top: 254, width: 216, height: 216, borderRadius: 108, border: "10px solid #fff", background: logo ? "#fff" : v.color, alignItems: "center", justifyContent: "center", overflow: "hidden", color: inkOn(v.color), fontFamily: "Fredoka", fontSize: 110 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logo ? <img src={logo} alt="" width={196} height={196} style={{ borderRadius: 98 }} /> : v.shopName.slice(0, 1).toUpperCase()}
      </div>
      <div style={{ display: "flex", flexDirection: "column", paddingLeft: 304, paddingRight: 56, paddingTop: 26 }}>
        <div style={{ ...clamp(1), fontFamily: "Fredoka", fontSize: fit(v.shopName, [[18, 72], [26, 58]], 46), lineHeight: 1.1 }}>{v.shopName}</div>
        <div style={{ ...clamp(2), fontSize: 32, marginTop: 10, lineHeight: 1.3, color: "#55506a" }}>{v.bio}</div>
      </div>
      <div style={{ display: "flex", position: "absolute", right: 56, bottom: 42 }}>
        <Brand size={36} />
      </div>
      <Stripe />
    </div>,
    pics.length === wanted.length && (!v.logo || !!logo),
  );
}
