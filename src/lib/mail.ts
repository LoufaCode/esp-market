/** Ce que la base donne contre un ticket. */
export type MailJob = {
  to: string;
  kind: "welcome" | "new_order" | "order_status" | "shop_live";
  name?: string;
  products?: { id: string; name: string; price: number; image: string }[];
  shop?: string;
  slug?: string;
  status?: "accepted" | "ready" | "declined";
  buyer?: string;
  code?: string;
  total?: number;
  pickup?: string;
  reason?: string | null;
  items?: { name: string; qty: number }[];
};

type Content = { subject: string; title: string; text: string; button: string; path: string; pose: string; color: string; ink: string };

const SITE = "https://esp-market.vercel.app";
const NAVY = "#0f1a3c", ORANGE = "#ff6b1a", YELLOW = "#ffc21a", BLUE = "#1c4fd8", GREEN = "#12804a";
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const francs = (n: number) => `${n.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ")} FCFA`;

function content(m: MailJob): Content {
  if (m.kind === "welcome")
    return {
      subject: "Bienvenue sur ESP Market",
      title: `Bienvenue${m.name ? `, ${m.name}` : ""} !`,
      text: "Moi, c'est Jaay. Ici, tu trouves ce que les étudiants de l'ESP vendent : à manger, des habits, de la tech, des services. Tu commandes, on te le remet à l'école.",
      button: "Voir ce qui se vend", path: "/recherche", pose: "coucou", color: YELLOW, ink: NAVY,
    };
  if (m.kind === "shop_live")
    return { subject: "Ta boutique est en ligne", title: "Ta boutique est en ligne !", text: `Toute l'école peut maintenant voir ${m.shop}. Ajoute tes produits, puis partage ton lien dans tes groupes.`, button: "Voir ma boutique", path: `/v/${m.slug}`, pose: "danse", color: ORANGE, ink: NAVY };
  if (m.kind === "new_order")
    return { subject: `Tu as une commande (n° ${m.code})`, title: "Tu as une commande !", text: `${m.buyer} attend ta réponse. Accepte vite, avant qu'on aille voir ailleurs.`, button: "Voir la commande", path: "/vendeur", pose: "telephone", color: ORANGE, ink: NAVY };
  if (m.status === "accepted") return { subject: `Ta commande est acceptée (n° ${m.code})`, title: "Ta commande est acceptée", text: `${m.shop} s'en occupe. On te prévient dès que c'est prêt.`, button: "Suivre ma commande", path: "/commandes", pose: "bravo", color: BLUE, ink: "#ffffff" };
  if (m.status === "ready") return { subject: `Ta commande est prête (n° ${m.code})`, title: "Ta commande est prête !", text: `${m.shop} t'attend. Tu paies directement le vendeur.`, button: "Voir ma commande", path: "/commandes", pose: "sac", color: GREEN, ink: "#ffffff" };
  return { subject: `Ta commande n'est pas possible (n° ${m.code})`, title: "Cette fois, ce n'est pas possible", text: `${m.shop} ne peut pas préparer ta commande${m.reason ? ` : « ${m.reason} »` : ""}. Tu n'as rien à payer.`, button: "Chercher ailleurs", path: "/recherche", pose: "cherche", color: YELLOW, ink: NAVY };
}

const table = 'role="presentation" border="0" cellpadding="0" cellspacing="0"';

/** Un mail à nos couleurs. Les boîtes mail ne lisent que des tableaux et des styles dans les balises. */
export function mail(m: MailJob, photo: (path: string) => string = (p) => p) {
  const c = content(m);
  const rows = m.items ? [...m.items.map((i) => `${i.qty} × ${i.name}`), `Total : ${francs(m.total ?? 0)}`, ...(m.pickup ? [`Lieu : ${m.pickup}`] : [])] : [];
  const products = m.products ?? [];
  const url = SITE + c.path;
  const why = "Tu reçois ce mail parce que tu as un compte sur ESP Market, un projet d'étudiants de l'ESP. Ce n'est pas un site officiel de l'école.";
  const card = (p: (typeof products)[number]) => `<td width="33%" valign="top" style="padding:0 5px"><a href="${esc(`${SITE}/p/${p.id}`)}" style="color:${NAVY};text-decoration:none">
<img src="${esc(photo(p.image))}" width="140" height="120" alt="${esc(p.name)}" style="display:block;width:100%;height:120px;object-fit:cover;border-radius:12px;background:#f4f1ec">
<span style="display:block;margin-top:8px;font-size:14px;line-height:1.3">${esc(p.name)}</span><strong style="display:block;margin-top:2px;font-size:15px">${francs(p.price)}</strong></a></td>`;
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(c.subject)}</title></head>
<body style="margin:0;background:#f4f1ec;font-family:'Trebuchet MS',Verdana,Arial,sans-serif;color:${NAVY}">
<div style="display:none;max-height:0;overflow:hidden">${esc(c.text)}</div>
<table ${table} width="100%"><tr><td align="center" style="padding:20px 10px">
<table ${table} width="100%" style="max-width:520px;background:#ffffff;border-radius:22px;overflow:hidden">
<tr><td style="background:${NAVY};padding:16px 24px;font-size:23px;font-weight:bold;letter-spacing:-0.5px;color:#ffffff"><a href="${SITE}" style="color:#ffffff;text-decoration:none">ESP<span style="color:${YELLOW}">market</span></a></td></tr>
<tr><td style="background:${c.color};padding:0 8px 0 24px"><table ${table} width="100%"><tr>
<td valign="middle" style="padding:26px 8px 26px 0;color:${c.ink};font-size:30px;line-height:1.12;font-weight:bold;letter-spacing:-0.5px">${esc(c.title).replace(/ !$/, "&nbsp;!")}</td>
<td width="150" align="right" valign="bottom"><img src="${SITE}/mail/${c.pose}.png" height="185" alt="Jaay, le kangourou d'ESP Market" style="display:block;height:185px;width:auto;margin-top:14px"></td>
</tr></table></td></tr>
<tr><td style="padding:24px 24px 4px;font-size:17px;line-height:1.5">${esc(c.text)}</td></tr>
${rows.length ? `<tr><td style="padding:14px 24px 0"><div style="padding:14px 18px;border-left:6px solid ${YELLOW};background:#fff7e0;border-radius:12px;font-size:16px;line-height:1.7">${rows.map((r) => (r.startsWith("Total") ? `<strong>${esc(r)}</strong>` : esc(r))).join("<br>")}</div></td></tr>` : ""}
${products.length ? `<tr><td style="padding:18px 19px 0"><p style="margin:0 5px 10px;font-size:18px;font-weight:bold">En vente en ce moment</p><table ${table} width="100%"><tr>${products.map(card).join("")}${'<td width="33%"></td>'.repeat(3 - products.length)}</tr></table></td></tr>` : ""}
<tr><td style="padding:22px 24px 26px"><a href="${esc(url)}" style="display:inline-block;background:${ORANGE};color:${NAVY};font-weight:bold;font-size:17px;text-decoration:none;padding:14px 26px;border-radius:14px">${esc(c.button)}</a></td></tr>
${m.kind === "welcome" ? `<tr><td style="padding:0 24px 26px"><table ${table} width="100%" style="background:${NAVY};border-radius:16px"><tr><td style="padding:18px 20px;color:#ffffff;font-size:16px;line-height:1.45"><strong style="font-size:19px">Et toi, tu vends quelque chose ?</strong><br>Ouvre ta boutique, c'est gratuit. <a href="${SITE}/vendeur" style="color:${YELLOW};font-weight:bold">Je commence</a></td></tr></table></td></tr>` : ""}
<tr><td style="background:#f9f6f1;padding:16px 24px;font-size:12px;line-height:1.5;color:#5b6278"><strong style="color:${NAVY};font-size:14px">Ñoo ci bon.</strong><br>${esc(why)}</td></tr>
</table></td></tr></table></body></html>`;
  const text = [
    c.title, c.text, rows.join("\n"), products.map((p) => `${p.name}, ${francs(p.price)} : ${SITE}/p/${p.id}`).join("\n"),
    `${c.button} : ${url}`, m.kind === "welcome" && `Tu vends quelque chose ? Ouvre ta boutique, c'est gratuit : ${SITE}/vendeur`, why,
  ].filter(Boolean).join("\n\n");
  return { to: m.to, subject: c.subject.replace(/\s+/g, " "), html, text };
}
