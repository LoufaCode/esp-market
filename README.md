# ESP Market — le campus a son marché

Le pont entre ceux qui vendent et ceux qui achètent à l'ESP : tu tapes ce que tu veux, tu vois qui le vend,
tu commandes sur WhatsApp en un clic. Pas de paiement en ligne, pas de livreur (un vendeur peut proposer d'apporter lui-même) : le rendez-vous et le
paiement se font entre l'acheteur et le vendeur, main à main.

Direction artistique, logo et prompt pour ChatGPT : [DESIGN.md](DESIGN.md).
Dossier de candidature PolyHack 2026 : https://claude.ai/artifact/7Gv7JnjjmHLoHwSrPCUwKs

Mettre la vraie version en ligne : [MISE-EN-LIGNE.md](MISE-EN-LIGNE.md).

## Lancer

```
npm install
npm run dev -- -p 3100
npm test
```

Sans clés Supabase, le développement utilise une base d'essai locale (mêmes migrations, comptes d'essai sur `/connexion`).

## Ce que fait le site

- **Acheteur** : recherche, fiche produit, commande enregistrée puis message WhatsApp déjà écrit, suivi de la commande, avis, commander à nouveau, boutiques suivies, alerte de retour.
- **Vendeur** (`/vendeur`) : ouvrir sa boutique (validée par l'administration), commandes à accepter, produits avec photos, stock et heure limite, chiffres des 7 derniers jours.
- **Administration** (`/admin`) : valider ou suspendre une boutique, traiter les signalements, voir les vrais chiffres.

Paiement et remise se font en main propre. Toutes les règles sont dans la base (`supabase/migrations`), pas dans le navigateur.
