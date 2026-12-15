# ESP Market — le campus a son marché

Le pont entre ceux qui vendent et ceux qui achètent à l'ESP : tu tapes ce que tu veux, tu vois qui le vend,
tu commandes sur WhatsApp en un clic. Pas de paiement en ligne, pas de livraison : le rendez-vous et le
paiement se font entre l'acheteur et le vendeur, main à main.

Direction artistique, logo et prompt pour ChatGPT : [DESIGN.md](DESIGN.md).
Dossier de candidature PolyHack 2026 : https://claude.ai/artifact/7Gv7JnjjmHLoHwSrPCUwKs

## Lancer

```
npm install
npm run dev
```

## Ce que fait le prototype

Côté acheteur :
- Accueil : recherche, catégories, « Dispo maintenant », top de la semaine, tout le campus.
- Recherche, avec « Je cherche… » quand personne ne vend le produit (les vendeurs voient ces demandes).
- Fiche produit : « Commander » ouvre WhatsApp avec le message déjà écrit ; « Me prévenir » si ce n'est pas dispo.
- Vitrine de chaque vendeur, à partager dans les groupes.
- Mes suivis : boutiques suivies, produits attendus, « C'est revenu ! ».

Côté vendeur (`/vendeur`) :
- Ouvrir sa boutique en 2 minutes (ou entrer dans une boutique de démo).
- Grand interrupteur « Je vends aujourd'hui » (pause de toute la boutique) et dispo produit par produit.
- Chiffres : demandes WhatsApp, vues, abonnés, personnes en attente.
- Ajouter / modifier un produit : photo ou illustration, prix, promo, « dispo jusqu'à », quantité restante.
- « Le campus cherche… », lien de boutique à partager, encart « Bientôt : passe dans le Top ».

## Limites du prototype

Les données vivent dans le navigateur (`localStorage`, `src/lib/store.ts`) : chaque appareil a sa propre copie
et les alertes ne marchent que sur l'appareil qui les a demandées. Pour un vrai lancement : brancher Supabase
(mêmes tables : vendeurs, produits, suivis, alertes, demandes), la connexion des vendeurs et de vraies
notifications. « Remettre la démo à zéro » en bas de page recharge les données de départ.
