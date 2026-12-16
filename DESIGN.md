# ESP Market — direction artistique

> Le campus a son marché. Simple, chaleureux, local. Pas « premium », pas « startup froide » : on doit avoir envie d'acheter un jus de madd.

## Idée centrale : le pont qui sourit

ESP Market est un **pont entre un vendeur et un acheteur**. Le logo et toute l'identité partent de là :
deux points (le vendeur, l'acheteur) reliés par une courbe qui forme un **sourire**. Ce sourire est
posé sur un **sac de courses** : le sac devient un petit visage content.

- Le sac = le marché.
- Les deux points = les deux personnes que l'on met en contact.
- La courbe = le pont, et le sourire de quelqu'un qui a trouvé ce qu'il cherchait.
- La anse du sac est elle aussi un arc, comme une arche de pont.

C'est la même logique que la flèche d'Amazon (un sens caché, un sourire) mais avec **notre** histoire :
on ne livre pas de A à Z, on **relie deux personnes**.

## Ce qui fait un bon logo (et comment on le respecte)

| Principe | Test | ESP Market |
| --- | --- | --- |
| Simple | On peut le dessiner de mémoire en 5 secondes | Un sac, deux points, un sourire |
| Mémorable | Quelqu'un peut le décrire à un ami | « Le sac qui sourit » |
| Polyvalent | Marche en noir et blanc, en 16 px, brodé sur une casquette | Formes pleines, pas de dégradé obligatoire |
| Approprié | Dit ce qu'on fait | Sac = acheter, sourire/pont = mettre en contact |
| Intemporel | Toujours bien dans 10 ans | Pas d'effet à la mode, typo arrondie classique |

Fichiers : `public/logo.svg` (logo complet), `src/app/icon.svg` (icône seule, onglet et écran d'accueil),
composant `src/components/Logo.tsx`.

## Prompt pour générer une variante avec ChatGPT (image)

À copier tel quel, puis comparer avec le logo SVG du site :

```
Design a flat vector logo for "ESP Market", a friendly student marketplace on a university campus in Dakar, Senegal.
Concept: "the smiling bridge". A simple rounded shopping bag seen from the front. Its handle is a smooth arch, like a small bridge.
On the front of the bag, two round dots (one for the seller, one for the buyer) are joined by a single curved line that forms a happy smile,
so the bag looks like a cheerful face. The smile line is also the "bridge" connecting the two people.
Style: flat, bold, geometric, rounded corners, thick consistent strokes, no gradients, no shadows, no 3D, no text inside the icon.
Colors: warm mango-orange bag (#FF6B1A) with a deep ink outline/details (#1F1A2E) on a cream background (#FFF6EC).
To the right of the icon, the wordmark "espmarket" in lowercase, in a rounded friendly geometric font (like Fredoka or Nunito, bold):
"esp" in deep ink (#1F1A2E) and "market" in mango-orange (#FF6B1A).
It must stay readable at 32 px and work in one single color (black on white). Centered, lots of white space, high resolution, square format.
Also show the icon alone on an orange rounded-square app tile.
```

## Couleurs

| Rôle | Couleur | Pourquoi |
| --- | --- | --- |
| Marque, boutons principaux | Orange madd `#FF6B1A` | La couleur de la pulpe du madd : chaude, appétissante, joyeuse |
| Texte, contrastes | Encre `#1F1A2E` | Plus doux qu'un noir pur |
| Fond | Crème `#FFF6EC` | Chaleureux, moins froid que le blanc |
| « Dispo maintenant » | Citron vert `#D7F25C` | Se voit tout de suite, sans faire « alerte » |
| Commander (WhatsApp) | Vert WhatsApp `#25D366` | L'acheteur sait d'avance que ça ouvre WhatsApp |
| Top, coups de cœur | Rose `#FF5C8A` | Touche fun pour les classements |

## Typographie

- Titres : **Fredoka** (arrondie, amicale).
- Texte : **Plus Jakarta Sans** (lisible, moderne).

## Formes et ambiance

- Cartes très arrondies (24 px), ombres douces, boutons en pilule.
- Produits présentés sur des tuiles pastel avec une grande illustration ou un emoji : tout le campus n'a pas de belles photos, ça reste joli quand même.
- Inspiré de Dribbble : gros titre, cartes en éventail avec des bulles « @vendeur », bandeau défilant coloré.

## Ce qu'on reprend d'Amazon (en version honnête)

| Biais | Sur Amazon | Chez nous |
| --- | --- | --- |
| Preuve sociale | Étoiles, « 10K+ achetés le mois dernier » | « 🔥 23 demandes cette semaine » = vrais clics sur Commander, abonnés d'une boutique |
| Rareté / urgence | « Plus que 2 en stock » | Seulement si le vendeur l'indique : « Dispo jusqu'à 14 h », « Plus que 5 » |
| Ancrage | Prix barré | Prix barré seulement si le vendeur fait une vraie promo |
| Friction minimale | Achat en 1 clic | 1 clic → WhatsApp avec le message déjà écrit, pas de compte pour acheter |
| Aversion à la perte | Liste d'envies, alertes | « Me prévenir quand c'est dispo », « Suivre la boutique » |
| Visages humains | Avis avec photos | Le prénom et l'avatar du vendeur partout : on achète à quelqu'un, pas à un site |

Règle : **aucun faux compteur, aucune fausse rareté**. Tous les chiffres viennent de vraies actions.

---

## V2 (15/12/2026) : style « vraie boutique », pas « IA »

Loufa a jugé la V1 « trop IA ». On copie la mise en page de Jumia / Amazon, qui a fait ses preuves, avec notre logo et notre orange.

**Ce qu'on fait**
- Fond gris clair (#f1f1f2), blocs blancs, coins de 4 px, ombre très légère.
- En-tête : bandeau orange fin, logo + grande barre de recherche + 2 liens, puis la liste des catégories.
- Accueil : catégories à gauche, bannière photo au centre, 2 encarts à droite ; tuiles de catégories en photo ; rangées de produits avec un bandeau de couleur et « Voir plus ».
- Recherche : filtres à gauche, résultats en liste (grande photo, prix, « En stock · jusqu'à 14 h », bouton Commander).
- Fiche produit : fil d'Ariane, photo, prix en gros, UN bouton (Commander sur WhatsApp ou Me prévenir), le vendeur à droite.
- Vraies photos (Wikimedia Commons, libres, crédits sur `/credits`) ; les vendeurs mettent leurs propres photos.
- Police Roboto pour le texte ; Fredoka seulement dans le logo.

**Ce qu'on ne fait plus** (signes d'un site « fait par IA »)
- Emojis à la place d'images ou d'icônes, pastilles arrondies partout, bulles « @pseudo » flottantes, cartes en éventail, bandeau défilant, gros titres à effet, phrases d'explication sous chaque bouton, compteurs « 🔥 », fonds en dégradé décoratifs.
- Règle : une page = une action principale. Le texte se limite à ce que le client doit savoir pour acheter.

## V3 (15/12/2026) : plus beau, plus moderne
- En-tête bleu nuit (#0f1a3c) + orange : même duo que l'en-tête d'Amazon, sérieux comme une grande école. Barre des catégories en dessous.
- Accueil façon Amazon : grande photo en haut, 4 cartes de catégories (4 photos chacune) posées dessus, puis rangées de produits.
- Fiche produit : galerie de photos, description et détails, encadré « Commander » à droite ; sur téléphone, prix + bouton toujours visibles en bas.
- Cartes et boutons arrondis (10-12 px), police DM Sans.
- Photos de démonstration : Pexels (qualité studio). Pour les vrais vendeurs : photos soignées (fond propre, lumière), comme leurs statuts WhatsApp.

## V4 (16/12/2026) : Jaay, la mascotte
- **Jaay** (« vendre » en wolof) : kangourou roux photoréaliste, bandana orange + badge « ESP », sourire brodé sur la poche (rappel du logo), produits du campus qui dépassent de la poche. Généré sur Google Flow (Nano Banana 3), prompts dans `design/mascotte-flow.md`, originaux dans `design/mascotte/`.
- Images détourées dans `public/mascotte/*.webp` (composant `Jaay`) : `hero` (accueil), `cherche` (recherche vide), `dodo` (suivis vides), `coucou` (ouvrir sa boutique), `bravo` (premier produit), `telephone` (fiche produit).
- Accueil (`HomeHero`) façon CozyPaws : gros titre, Jaay qui sort de derrière la carte bleu nuit « Voir ce qui est dispo », deux chiffres réels de chaque côté, deux produits qui flottent (grand écran).
- Logos des boutiques de démo : `public/boutiques/<slug>.svg`.
