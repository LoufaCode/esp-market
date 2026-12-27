export type WhatsAppJob = { to: string; name: string; code: string; total: number; items: { name: string; qty: number }[] };

/** Meta refuse les retours à la ligne et les longues suites d'espaces dans une variable. */
const line = (s: string, max: number) => {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};

/** Le message envoyé à Meta. Le texte autour des quatre variables est le modèle validé chez eux. */
export function newOrder(j: WhatsAppJob, image: string) {
  const items = line(j.items.map((i) => `${i.qty} × ${i.name}`).join(", ") || "Voir le détail sur le site", 300);
  return {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: j.to,
    type: "template",
    template: {
      name: "nouvelle_commande",
      language: { code: "fr" },
      components: [
        { type: "header", parameters: [{ type: "image", image: { link: image } }] },
        { type: "body", parameters: [line(j.name, 40) || "toi", items, String(j.total).replace(/\B(?=(\d{3})+$)/g, " "), j.code].map((text) => ({ type: "text", text })) },
      ],
    },
  };
}
