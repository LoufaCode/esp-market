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

type Content = { subject: string; hero: string; title: string; text: string; button: string; path: string };

const SITE = "https://esp-market.vercel.app";
const NAVY = "#0f1a3c", ORANGE = "#ff6b1a", GREEN = "#0f7a45", CREAM = "#fbf5ec", GREY = "#5b6278";
const FONT = "'DM Sans','Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const francs = (n: number) => `${n.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ")} FCFA`;

/** Le grand titre est dessiné dans l'image (public/mail/h-…), dans notre police : les boîtes mail n'en chargent pas. */
const HERO: Record<string, string> = {
  bienvenue: "Te voilà enfin.", commande: "Hé ! Tu as une commande.", acceptee: "C'est accepté.",
  prete: "C'est prêt. Viens le chercher.", impossible: "Pas cette fois.", boutique: "Ta boutique est ouverte.",
};
const RAYONS = [["manger", "Manger"], ["boissons", "Boissons"], ["chaussures", "Chaussures"], ["beaute", "Beauté"]];

function content(m: MailJob): Content {
  if (m.kind === "welcome")
    return {
      subject: "Bienvenue sur ESP Market", hero: "bienvenue", title: m.name ? `Salut ${m.name} !` : "Salut !",
      text: "Ici, tu trouves ce que les étudiants vendent à l'ESP. Tu commandes, et tu récupères à l'école.",
      button: "Voir ce qui se vend", path: "/recherche",
    };
  if (m.kind === "shop_live")
    return { subject: "Ta boutique est en ligne", hero: "boutique", title: m.shop ?? "", text: "Toute l'école peut la voir. Mets tes plus belles photos, puis partage ton lien dans tes groupes.", button: "Voir ma boutique", path: `/v/${m.slug}` };
  if (m.kind === "new_order")
    return { subject: `Tu as une commande (n° ${m.code})`, hero: "commande", title: `${m.buyer} attend ta réponse.`, text: "Réponds vite, avant qu'on aille voir ailleurs.", button: "Répondre à la commande", path: "/vendeur" };
  if (m.status === "accepted")
    return { subject: `Ta commande est acceptée (n° ${m.code})`, hero: "acceptee", title: `${m.shop} s'en occupe.`, text: "On te prévient dès que c'est prêt.", button: "Suivre ma commande", path: "/commandes" };
  if (m.status === "ready")
    return { subject: `Ta commande est prête (n° ${m.code})`, hero: "prete", title: `${m.shop} t'attend.`, text: "Tu paies directement le vendeur.", button: "Voir ma commande", path: "/commandes" };
  return { subject: `Ta commande n'est pas possible (n° ${m.code})`, hero: "impossible", title: `${m.shop} ne peut pas.`, text: `${m.reason ? `Sa réponse : « ${m.reason} ». ` : ""}Tu n'as rien à payer. D'autres vendeurs ont peut-être ce qu'il te faut.`, button: "Chercher ailleurs", path: "/recherche" };
}

const table = 'role="presentation" border="0" cellpadding="0" cellspacing="0"';
const image = (name: string, w: number, h: number, alt: string, bg = NAVY, round = 0) =>
  `<img src="${SITE}/mail/${name}.jpg" width="${w}" alt="${esc(alt)}" style="display:block;width:100%;max-width:${w}px;height:auto;aspect-ratio:${w}/${h};border:0;border-radius:${round}px;background:${bg};color:${bg === NAVY ? "#ffffff" : NAVY};font-size:28px;font-weight:bold;text-align:center">`;
const button = (label: string, url: string, bg = ORANGE, ink = NAVY) =>
  `<table ${table} align="center" style="margin:0 auto"><tr><td align="center" style="background:${bg};border-radius:99px"><a href="${esc(url)}" style="display:inline-block;padding:17px 34px;color:${ink};font-size:18px;font-weight:bold;text-decoration:none">${esc(label)}</a></td></tr></table>`;
const h2 = (t: string) => `<h2 style="margin:0 0 16px;font-size:24px;line-height:1.15;letter-spacing:-0.5px;text-align:center;color:${NAVY}">${t}</h2>`;

/** Où en est la commande : trois ronds, reliés. */
function steps(done: number) {
  const names = ["Envoyée", "Acceptée", "Prête"];
  return `<table ${table} width="100%" style="margin:0 0 22px;table-layout:fixed"><tr>${names.map((n, i) => `<td align="center" style="font-size:14px;line-height:1.3;color:${i < done ? NAVY : GREY};font-weight:${i < done ? "bold" : "normal"}">
<table ${table} align="center" style="margin:0 auto 7px"><tr><td align="center" width="36" height="36" style="width:36px;height:36px;border-radius:36px;background:${i < done ? GREEN : "#e9e2d6"};color:${i < done ? "#ffffff" : GREY};font-size:17px;font-weight:bold">${i < done ? "&#10003;" : i + 1}</td></tr></table>${n}</td>`).join("")}</tr></table>`;
}

/** Le ticket de la commande. */
function ticket(m: MailJob) {
  if (!m.items) return "";
  const line = (a: string, b: string, big = false) => `<tr><td style="padding:${big ? "14px 0 0" : "0 0 9px"};font-size:${big ? 20 : 17}px;${big ? `font-weight:bold;border-top:2px dashed #d9cdb8` : ""}">${esc(a)}</td><td align="right" style="padding:${big ? "14px 0 0" : "0 0 9px 12px"};font-size:${big ? 24 : 17}px;font-weight:bold;white-space:nowrap;${big ? "border-top:2px dashed #d9cdb8" : ""}">${esc(b)}</td></tr>`;
  return `<table ${table} width="100%" style="background:${CREAM};border-radius:20px"><tr><td style="padding:22px 22px 24px">
<p style="margin:0 0 16px;font-size:14px;color:${GREY}">Commande n° <strong style="color:${NAVY}">${esc(m.code ?? "")}</strong></p>
<table ${table} width="100%">${m.items.map((i) => line(i.name, `× ${i.qty}`)).join("")}${line("Total", francs(m.total ?? 0), true)}</table>
${m.pickup ? `<p style="margin:16px 0 0;font-size:15px;line-height:1.4">Où : <strong>${esc(m.pickup)}</strong></p>` : ""}</td></tr></table>`;
}

/** Un mail à nos couleurs. Les boîtes mail ne lisent que des tableaux et des styles dans les balises. */
export function mail(m: MailJob, photo: (path: string) => string = (p) => p, at = Date.now(), team: { phone: string; email: string } = { phone: "", email: "" }) {
  const chat = `https://wa.me/${team.phone.replace(/\D/g, "")}`;
  const c = content(m);
  const d = new Date(at), month = d.getUTCMonth(), day = d.getUTCDate();
  const noel = month === 11 || (month === 0 && day === 1); // comme isNoel() sur le site
  const voeux = month === 11 && day >= 24 ? d.getUTCFullYear() + 1 : month === 0 && day <= 15 ? d.getUTCFullYear() : 0;
  const welcome = m.kind === "welcome";
  const products = m.products ?? [];
  const url = SITE + c.path;
  const wish = `Belle année ${voeux}, avec de bonnes notes et de bons plats.`;
  const why = "Tu reçois ce mail parce que tu as un compte sur ESP Market, un projet d'étudiants de l'ESP. Ce n'est pas un site officiel de l'école.";
  const section = (inner: string, bg = "#ffffff", pad = "34px 28px") => `<tr><td class="s" style="background:${bg};padding:${pad}">${inner}</td></tr>`;
  const css = (u: string) => encodeURI(u).replace(/['()]/g, (x) => `%${x.charCodeAt(0).toString(16)}`);
  const card = (p: (typeof products)[number]) => {
    const link = esc(`${SITE}/p/${p.id}`);
    return `<td width="33%" valign="top" style="padding:0 5px"><table ${table} width="100%"><tr><td height="150" style="height:150px;border-radius:16px;background:#e9e2d6 url('${esc(css(photo(p.image)))}') center/cover no-repeat"><a href="${link}" style="display:block;height:150px;font-size:1px;color:transparent;text-decoration:none">&nbsp;</a></td></tr></table>
<a href="${link}" style="display:block;margin-top:10px;color:${NAVY};font-size:15px;line-height:1.3;text-decoration:none">${esc(p.name)}<strong style="display:block;margin-top:3px;font-size:16px">${francs(p.price)}</strong></a></td>`;
  };
  const rayon = ([id, label]: string[]) => `<td width="50%" style="padding:5px"><a href="${SITE}/recherche?cat=${id}">${image(`c-${id}`, 262, 150, label, "#ffffff", 18)}</a></td>`;

  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${esc(c.subject)}</title>
<style>@media (max-width:480px){.s{padding-left:18px!important;padding-right:18px!important}.o{padding:0!important}.c{border-radius:0!important}}</style></head>
<body style="margin:0;background:#efe7da;font-family:${FONT};color:${NAVY}">
<div style="display:none;max-height:0;overflow:hidden">${esc(`${c.title} ${c.text}`)}</div>
<table ${table} width="100%" style="background:#efe7da"><tr><td class="o" align="center" style="padding:24px 10px">
<table ${table} width="100%" class="c" style="max-width:600px;background:#ffffff;border-radius:28px;overflow:hidden">
<tr><td><a href="${esc(url)}">${image(`h-${c.hero}${noel ? "-noel" : ""}`, 600, 620, HERO[c.hero])}</a></td></tr>
${section(`${m.kind === "order_status" && m.status !== "declined" ? steps(m.status === "ready" ? 3 : 2) : ""}<h1 style="margin:0 0 10px;font-size:29px;line-height:1.15;letter-spacing:-0.7px;text-align:center">${esc(c.title).replace(/ !$/, "&nbsp;!")}</h1>
<p style="margin:0 0 26px;font-size:18px;line-height:1.5;text-align:center;color:#3a4362">${esc(c.text)}</p>${m.items ? `${ticket(m)}<div style="height:26px"></div>` : ""}${button(c.button, url)}
${welcome ? `<p style="margin:22px 0 0;font-size:15px;text-align:center;color:${GREY}">Et lui, là-haut, c'est Jaay, notre mascotte.</p>` : ""}`)}
${products.length ? section(`${h2("En vente en ce moment")}<table ${table} width="100%" style="table-layout:fixed"><tr>${products.map(card).join("")}${'<td width="33%"></td>'.repeat(3 - products.length)}</tr></table>`, CREAM, "34px 23px") : ""}
${welcome ? section(`${h2("Tu cherches quoi ?")}<table ${table} width="100%" style="table-layout:fixed"><tr>${RAYONS.slice(0, 2).map(rayon).join("")}</tr><tr>${RAYONS.slice(2).map(rayon).join("")}</tr></table>`, "#ffffff", "34px 23px")
    + `<tr><td><a href="${SITE}/vendeur">${image("vendre", 600, 290, "Toi aussi, vends. C'est gratuit.")}</a></td></tr>` + section(button("Ouvrir ma boutique", `${SITE}/vendeur`), CREAM, "26px 28px 30px") : ""}
${voeux ? `<tr><td><a href="${SITE}">${image("annee", 600, 320, "Bonne année ! De la part de Jaay et de toute l'équipe.")}</a></td></tr>` + section(`<p style="margin:0;font-size:19px;line-height:1.45;text-align:center;font-weight:bold">${wish}</p>`, CREAM, "24px 34px 26px") : ""}
${section(`<p style="margin:0 0 6px;font-size:22px;font-weight:bold;letter-spacing:-0.4px">Ñoo ci bon</p><p style="margin:0 0 18px;font-size:16px"><a href="${SITE}/whatsapp" style="color:${GREEN};font-weight:bold">Rejoins le groupe WhatsApp</a></p>${team.phone || team.email ? `<p style="margin:0 0 18px;font-size:15px;line-height:1.7">Un souci, une question ? Écris-nous.<br>${[
    team.phone && `WhatsApp : <a href="${chat}" style="color:${NAVY};font-weight:bold;white-space:nowrap">${esc(team.phone)}</a>`,
    team.email && `Mail : <a href="mailto:${esc(team.email)}" style="color:${NAVY};font-weight:bold">${esc(team.email)}</a>`,
  ].filter(Boolean).join("<br>")}</p>` : ""}<p style="margin:0;font-size:12px;line-height:1.5;color:${GREY}">${esc(why)}</p>`, "#ffffff", "30px 34px 34px").replace('<td class="s" style="', '<td class="s" align="center" style="')}
</table></td></tr></table></body></html>`;

  const rows = m.items ? [...m.items.map((i) => `${i.qty} × ${i.name}`), `Total : ${francs(m.total ?? 0)}`, ...(m.pickup ? [`Lieu : ${m.pickup}`] : [])] : [];
  const text = [
    HERO[c.hero], c.title, c.text, rows.join("\n"), products.map((p) => `${p.name}, ${francs(p.price)} : ${SITE}/p/${p.id}`).join("\n"),
    `${c.button} : ${url}`, welcome && `Tu vends quelque chose ? Ouvre ta boutique, c'est gratuit : ${SITE}/vendeur`, voeux && wish, `Le groupe WhatsApp : ${SITE}/whatsapp`,
    team.phone && `Un souci, une question ? WhatsApp : ${team.phone}${team.email && `, mail : ${team.email}`}`, why,
  ].filter(Boolean).join("\n\n");
  return { to: m.to, subject: c.subject.replace(/\s+/g, " "), html, text };
}
