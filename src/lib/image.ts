import { rpc, UserError } from "./backend";

type Picture = { width: number; height: number; draw: CanvasImageSource };

function viaImage(blob: Blob): Promise<Picture> {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(blob);
    const el = new Image();
    // On garde l'adresse un moment : la photo n'est vraiment lue qu'au dessin.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    el.onload = () => (el.naturalWidth ? ok({ width: el.naturalWidth, height: el.naturalHeight, draw: el }) : no(new Error("vide")));
    el.onerror = () => no(new Error("balise image"));
    el.src = url;
  });
}

const trouble = (step: string, file: File, e: unknown) =>
  void rpc("photo_trouble", { p_step: step, p_type: file.type, p_size: file.size, p_info: `${(e as Error)?.message ?? e} | ${navigator.userAgent}` }).catch(() => {});

const viaBitmap = async (blob: Blob): Promise<Picture> => {
  const b = await createImageBitmap(blob);
  return { width: b.width, height: b.height, draw: b };
};

/** La copie passe avant : sur Android, la photo vient d'une autre appli et peut disparaître. */
async function viaCopy(file: File): Promise<Picture> {
  const bytes = await file.arrayBuffer();
  if (!bytes.byteLength) throw new Error("fichier vide");
  const blob = new Blob([bytes], { type: file.type || "image/jpeg" });
  return viaImage(blob).catch(() => viaBitmap(blob));
}

/**
 * Lit la photo choisie. Certains téléphones ne répondent jamais à l'une des méthodes, sans erreur :
 * si la première échoue ou traîne, les suivantes partent à côté, et la première qui réussit gagne.
 */
async function read(file: File): Promise<Picture> {
  const ways = [viaCopy, viaImage, viaBitmap];
  const errors: string[] = [];
  return new Promise((ok, no) => {
    let next = 0;
    const start = () => {
      const k = next++;
      if (k >= ways.length) return;
      const slow = setTimeout(start, 3000);
      ways[k](file)
        .then(ok)
        .catch((e) => {
          errors.push(`${k + 1}: ${(e as Error)?.message ?? e}`);
          clearTimeout(slow);
          if (errors.length === ways.length) no(new Error(errors.join(" ; ")));
          else if (next === k + 1) start();
        });
    };
    start();
  });
}

/** Une photo qui ne répond plus ne doit pas laisser la personne attendre pour rien. */
function draw(...a: Parameters<typeof paint>): Promise<Blob> {
  const late = new Promise<never>((_, no) => setTimeout(() => no(new Error("trop long")), 20_000));
  return Promise.race([paint(...a), late]).catch((e) => {
    trouble("lecture", a[0], e);
    throw new UserError("Cette photo ne passe pas. Ouvre-la, fais une capture d'écran, et choisis la capture.");
  });
}

async function paint(file: File, size: (w: number, h: number) => { w: number; h: number; k: number }, background?: string, top = 0.5): Promise<Blob> {
  const img = await read(file);
  const { w, h, k } = size(img.width, img.height);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  if (background) {
    g.fillStyle = background;
    g.fillRect(0, 0, w, h);
  }
  g.drawImage(img.draw, (w - img.width * k) / 2, (h - img.height * k) * top, img.width * k, img.height * k);
  const as = (type: string) => new Promise<Blob | null>((ok) => c.toBlob(ok, type, 0.78));
  const webp = await as("image/webp");
  // Safari ancien ne sait pas écrire le WebP et renvoie autre chose.
  const out = webp?.type === "image/webp" ? webp : await as("image/jpeg");
  if (!out) throw new Error("photo illisible");
  return out;
}

/** Réduit la photo pour qu'elle reste légère sur une connexion lente. Redessiner efface aussi le lieu de prise de vue. */
export const shrink = (file: File, max = 800) =>
  draw(file, (w, h) => {
    const k = Math.min(1, max / Math.max(w, h));
    return { w: Math.round(w * k), h: Math.round(h * k), k };
  });

/** Photo de profil : le carré du milieu, un peu haut pour garder le visage. */
export const face = (file: File, side = 256) => draw(file, (w, h) => ({ w: side, h: side, k: side / Math.min(w, h) }), "#ffffff", 0.35);

/** Logo carré de 320 px : rien n'est coupé, le vide est rempli en blanc. */
export const square = (file: File, side = 320) => draw(file, (w, h) => ({ w: side, h: side, k: side / Math.max(w, h) }), "#ffffff");

/** Forme de la bannière sur téléphone. Sur ordinateur, elle est entière et les côtés sont floutés. */
export const COVER_RATIO = 5 / 2;
/** En dessous de cette forme, l'image est « en hauteur » : elle prend au moins cette part de la largeur. */
export const TALL = 0.9;
export const TALL_WIDTH = 0.45;

/** Dessine la bannière cadrée par le vendeur. Le vide est rempli par la même image, floutée. */
export async function cover(url: string, at: { left: number; top: number; w: number; h: number }, width = 1400): Promise<Blob> {
  const img = await new Promise<HTMLImageElement>((ok, no) => {
    const el = new Image();
    el.onload = () => ok(el);
    el.onerror = () => no(new Error("banniere"));
    el.src = url;
  });
  const height = Math.round(width / COVER_RATIO);
  const make = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });
  const c = make(width, height);
  const g = c.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, width, height);
  if (at.left > 0.001 || at.top > 0.001 || at.left + at.w < 0.999 || at.top + at.h < 0.999) {
    // Safari ne sait pas flouter un canvas : réduire très fort puis agrandir donne le même effet.
    const k = Math.max(20 / img.naturalWidth, 8 / img.naturalHeight);
    const tiny = make(20, 8);
    const t = tiny.getContext("2d")!;
    t.imageSmoothingQuality = "high";
    t.drawImage(img, (20 - img.naturalWidth * k) / 2, (8 - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
    const mid = make(160, 64);
    const m = mid.getContext("2d")!;
    m.imageSmoothingQuality = "high";
    m.drawImage(tiny, 0, 0, 160, 64);
    g.drawImage(mid, 0, 0, width, height);
  }
  g.drawImage(img, at.left * width, at.top * height, at.w * width, at.h * height);
  const as = (type: string) => new Promise<Blob | null>((ok) => c.toBlob(ok, type, 0.82));
  const webp = await as("image/webp");
  const out = webp?.type === "image/webp" ? webp : await as("image/jpeg");
  if (!out) throw new Error("banniere");
  return out;
}
