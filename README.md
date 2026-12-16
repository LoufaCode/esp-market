# ESP Market — tout le campus dans une poche

Le pont entre ceux qui vendent et ceux qui achètent sur le campus : tu tapes ce que tu veux, tu vois qui le
vend, tu le contactes sur WhatsApp en un clic. Pas de paiement en ligne, pas de livraison : le rendez-vous et
le paiement se font entre l'acheteur et le vendeur, en main propre.

Projet étudiant né au hackathon PolyHack. Ce n'est pas un service officiel de l'École Supérieure Polytechnique
(l'autorisation d'utiliser le nom est à obtenir, voir `docs/EXPLOITATION.md`).

- Direction artistique et règles d'honnêteté des chiffres : [DESIGN.md](DESIGN.md)
- Installation, mise en ligne, administration au quotidien : [docs/EXPLOITATION.md](docs/EXPLOITATION.md)
- Suivi des 47 anomalies de l'audit : [docs/REMEDIATION.md](docs/REMEDIATION.md)

## Lancer en local

```bash
npm install
npm run db:start                 # Supabase local (Docker requis)
cp .env.example .env.local       # puis coller les clés de `npx supabase status -o env`
npm run dev                      # http://localhost:3000 ; codes de connexion sur http://127.0.0.1:54324
```

## Ce que fait ESP Market

**Sans compte** : accueil avec « Disponible maintenant », recherche tolérante (accents, pluriels, fautes de
frappe, mots wolof : *bouye*, *thiakry*…), filtres et tri, fiches produit avec bouton « Contacter » qui ouvre
WhatsApp avec le message déjà écrit, vitrines des boutiques, partage avec aperçu WhatsApp, et « Je cherche… »
quand personne ne vend le produit (les vendeurs le voient dans « Le campus cherche »).

**Avec un compte** (e-mail + code à 6 chiffres, sans mot de passe) :
- « Me prévenir » quand un produit revient, suivre une boutique, notifications sur tous ses appareils ;
- signaler une annonce ou une boutique.

**Vendeurs** (`/vendeur`) : ouvrir sa boutique (validée par l'administration, ou tout de suite avec une
adresse e-mail de l'école si ce domaine est configuré), interrupteur « Je vends aujourd'hui », produits avec
photos, prix, promo, « dispo jusqu'à 14 h », quantité, bouton « 1 vendu », chiffres des 7 derniers jours
(contacts WhatsApp = clics, pas des ventes), fermeture de la boutique et suppression du compte.

**Administration** (`/admin`) : validation des boutiques, signalements, comptes (vérification ESP,
suspension), annonces et demandes masquables, journal de toutes les actions, réglages.

## Technique

Next.js 16 (App Router, Cache Components), React 19, Tailwind 4, Supabase (Postgres avec RLS, Auth, Storage),
Zod, Vitest, Playwright. La sécurité est appliquée par la base : voir `supabase/migrations/` et
`tests/db/permissions.test.ts`.

| Commande | Rôle |
| --- | --- |
| `npm run lint` / `npm run typecheck` | Qualité du code |
| `npm test` | Tests unitaires |
| `npm run test:db` | Permissions vérifiées directement dans la base locale |
| `npm run build && npm run test:e2e` | Parcours complets, accessibilité, mobile 320 px, hors connexion |
