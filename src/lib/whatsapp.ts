export type WhatsAppJob = { to: string; code: string; total: number; items: { name: string; qty: number }[] };

/** Meta refuse les retours à la ligne et les longues suites d'espaces dans une variable. */
const line = (s: string, max: number) => {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};

/** Le message envoyé à Meta. Le texte autour des trois variables est le modèle validé chez eux. */
export function newOrder(j: WhatsAppJob) {
  const items = line(j.items.map((i) => `${i.qty} × ${i.name}`).join(", ") || "Voir le détail sur le site", 300);
  return {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: j.to,
    type: "template",
    template: {
      name: "nouvelle_commande",
      language: { code: "fr" },
      components: [{ type: "body", parameters: [j.code, items, String(j.total).replace(/\B(?=(\d{3})+$)/g, " ")].map((text) => ({ type: "text", text })) }],
    },
  };
}
