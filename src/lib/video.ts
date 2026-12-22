/** Vidéo d'un produit : elle reste chez TikTok, YouTube ou Instagram, on ne garde que son adresse. */
export type Video = { url: string; embed: string; site: string; tall: boolean };

export function parseVideo(raw: string | null | undefined): Video | null {
  const t = (raw ?? "").trim();
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase().replace(/^(www|m)\./, "");
  if (host === "tiktok.com") {
    const m = u.pathname.match(/^\/(@[\w.-]{1,30})\/video\/(\d{10,25})/);
    return m && { url: `https://www.tiktok.com/${m[1]}/video/${m[2]}`, embed: `https://www.tiktok.com/player/v1/${m[2]}?rel=0&autoplay=1`, site: "TikTok", tall: true };
  }
  if (host === "youtube.com" || host === "youtu.be") {
    const short = u.pathname.match(/^\/shorts\/([\w-]{11})(?:\/|$)/);
    const id = short?.[1] ?? (host === "youtu.be" ? u.pathname.slice(1) : u.pathname === "/watch" ? (u.searchParams.get("v") ?? "") : "");
    if (!/^[\w-]{11}$/.test(id)) return null;
    return { url: short ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`, embed: `https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=1&playsinline=1`, site: "YouTube", tall: !!short };
  }
  if (host === "instagram.com") {
    const m = u.pathname.match(/^\/(?:[\w.]+\/)?(?:reels?|p)\/([\w-]{5,30})/);
    return m && { url: `https://www.instagram.com/reel/${m[1]}/`, embed: `https://www.instagram.com/reel/${m[1]}/embed/`, site: "Instagram", tall: true };
  }
  return null;
}

/** Le bouton « Partager » de TikTok donne une adresse courte : seul le serveur peut savoir où elle mène. */
export function shortTikTok(raw: string): string | null {
  const m = raw.trim().match(/^(?:https?:\/\/)?(?:(vm|vt)\.tiktok\.com\/|(?:www\.|m\.)?tiktok\.com\/t\/)([A-Za-z0-9]{5,20})\/?(?:\?.*)?$/i);
  return m && (m[1] ? `https://${m[1].toLowerCase()}.tiktok.com/${m[2]}/` : `https://www.tiktok.com/t/${m[2]}/`);
}

/** Adresse complète, prête à enregistrer. null : ce n'est pas une vidéo qu'on sait lire. */
export async function resolveVideo(raw: string): Promise<string | null> {
  const v = parseVideo(raw);
  if (v) return v.url;
  if (!shortTikTok(raw)) return null;
  try {
    const r = await fetch(`/api/video?u=${encodeURIComponent(raw.trim())}`);
    return r.ok ? ((await r.json()) as { url: string | null }).url : null;
  } catch {
    return null;
  }
}
