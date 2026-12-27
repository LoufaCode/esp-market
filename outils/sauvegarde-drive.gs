/**
 * Reçoit chaque nuit la copie de la base d'ESP Market et la range dans Google Drive.
 * À coller dans script.google.com avec le compte espmarket.sn@gmail.com.
 * Cette adresse sait seulement AJOUTER une copie : elle ne renvoie, ne montre et n'efface rien à la demande.
 */
const DOSSIER = 'ESP Market - Sauvegardes';
const PHOTOS = 'https://zeksmbukuldxvfjrzrqb.supabase.co/storage/v1/object/public/';
const JOURS = 60;
const P = PropertiesService.getScriptProperties();

/** À lancer une seule fois à la main : crée le dossier et la surveillance du matin. */
function installer() {
  dossier_();
  if (!ScriptApp.getProjectTriggers().some((t) => t.getHandlerFunction() === 'surveiller'))
    ScriptApp.newTrigger('surveiller').timeBased().everyDays(1).atHour(9).create();
  console.log('Prêt.');
}

function doPost(e) {
  let q;
  try { q = JSON.parse(e.postData.contents); } catch (_) { return dire_('refus'); }
  if (!q || typeof q.key !== 'string' || !/^[0-9a-f]{64}$/.test(q.key) || !q.data || !q.data.shops) return dire_('refus');
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(20000)) return dire_('occupe');
  try {
    // La première copie apporte la clé, créée par la base : personne ne la voit. Ensuite, elle ne change plus.
    if (!P.getProperty('CLE')) P.setProperty('CLE', q.key);
    if (q.key !== P.getProperty('CLE')) return dire_('refus');
    // 12 copies par jour au plus : personne ne peut remplir le Drive.
    const jour = Utilities.formatDate(new Date(), 'Africa/Dakar', 'yyyy-MM-dd');
    const vu = (P.getProperty('COMPTE') || '').split(' ');
    const n = vu[0] === jour ? Number(vu[1]) + 1 : 1;
    if (n > 12) return dire_('trop');
    P.setProperty('COMPTE', jour + ' ' + n);

    const nom = 'esp-market-' + Utilities.formatDate(new Date(), 'Africa/Dakar', 'yyyy-MM-dd-HHmmss') + '.json';
    dossier_().createFile(nom, JSON.stringify(q.data), 'application/json');
    P.setProperty('DERNIERE', String(Date.now()));
    ranger_();
    photos_(q.data._photos || []);
    return dire_('ok');
  } finally { verrou.releaseLock(); }
}

/** Les copies de plus de 60 jours vont à la corbeille, mais les 10 dernières restent toujours. */
function ranger_() {
  const it = dossier_().getFilesByType('application/json'), l = [];
  while (it.hasNext()) { const f = it.next(); l.push([f.getDateCreated().getTime(), f]); }
  l.sort((a, b) => b[0] - a[0]).slice(10).forEach(([t, f]) => { if (t < Date.now() - JOURS * 864e5) f.setTrashed(true); });
}

/** Copie les nouvelles photos publiques, 150 au plus par nuit. Le reste vient la nuit suivante. */
function photos_(liste) {
  const d = sous_('Photos'), deja = {}, it = d.getFiles(), fin = Date.now() + 4 * 6e4;
  while (it.hasNext()) deja[it.next().getName()] = 1;
  let n = 0;
  for (const p of liste) {
    if (!/^[\w-]+$/.test(p.bucket) || !/^[\w./-]+$/.test(p.name) || p.name.includes('..')) continue;
    const nom = p.bucket + '__' + p.name.replace(/\//g, '__');
    if (deja[nom]) continue;
    if (++n > 150 || Date.now() > fin) break;
    const r = UrlFetchApp.fetch(PHOTOS + p.bucket + '/' + p.name, { muteHttpExceptions: true });
    if (r.getResponseCode() === 200) d.createFile(r.getBlob().setName(nom));
  }
}

/** Chaque matin : un mail si aucune copie n'est arrivée depuis 2 jours. */
function surveiller() {
  if (Date.now() - Number(P.getProperty('DERNIERE') || 0) > 2 * 864e5)
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'ESP Market : pas de sauvegarde depuis 2 jours',
      "La copie de la base n'est pas arrivée dans Google Drive. Regarde si le projet Supabase est en pause.");
}

function dossier_() { const it = DriveApp.getFoldersByName(DOSSIER); return it.hasNext() ? it.next() : DriveApp.createFolder(DOSSIER); }
function sous_(n) { const d = dossier_(), it = d.getFoldersByName(n); return it.hasNext() ? it.next() : d.createFolder(n); }
function dire_(m) { return ContentService.createTextOutput(m); }
