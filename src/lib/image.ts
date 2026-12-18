async function draw(file: File, size: (w: number, h: number) => { w: number; h: number; k: number }, background?: string): Promise<Blob> {
  const img = await createImageBitmap(file, { imageOrientation: "from-image" });
  const { w, h, k } = size(img.width, img.height);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  if (background) {
    g.fillStyle = background;
    g.fillRect(0, 0, w, h);
  }
  g.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k);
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

/** Logo carré de 320 px : rien n'est coupé, le vide est rempli en blanc. */
export const square = (file: File, side = 320) => draw(file, (w, h) => ({ w: side, h: side, k: side / Math.max(w, h) }), "#ffffff");
