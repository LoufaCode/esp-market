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

## Référence actuelle (à jour au 16/12/2026)

Cette section fait foi. Les versions précédentes sont résumées en bas de page, pour l'histoire.

### Couleurs (`src/app/globals.css`)

| Rôle | Jeton | Valeur | Règle |
| --- | --- | --- | --- |
| Marque (logo, accents, focus) | `madd` | `#FF6B1A` | Orange madd. Jamais pour du texte blanc dessus : contraste trop faible. |
| Boutons principaux, texte orange | `madd-strong` / `madd-dark` | `#C2410C` / `#B93F0A` | Version foncée de l'orange : contraste ≥ 4,5:1 avec le blanc. |
| Fond doux orange | `madd-soft` | `#FFF1E8` | Encarts, chiffres. |
| En-tête, cartes sombres | `navy` / `navy-2` | `#0F1A3C` / `#1B2A57` | Bleu nuit. |
| Texte | `ink` / `ink-soft` | `#161A2B` / `#5A6175` | `ink-soft` passe le contraste AA sur blanc et sur `page`. |
| Fond de page, bordures | `page` / `line` | `#EEF0F4` / `#E3E6EC` | |
| Disponible, succès | `ok` | `#0F7A42` | Vert lisible sur blanc. |
| Contacter sur WhatsApp | `wa` / `wa-dark` | `#0B7A3B` / `#096631` | Vert WhatsApp foncé : texte blanc lisible. |
| Erreur | `bad` | `#D6293E` | |

Couleur d'une boutique (sans logo) : choisie dans `SHOP_COLORS`, le texte de la pastille passe
automatiquement en blanc ou en bleu nuit selon le contraste (`readableOn`).

### Typographie

- **Fredoka** : le logo « espmarket » uniquement.
- **DM Sans** : tout le reste (titres et texte). Fichiers locaux via `@fontsource-variable`, aucun appel à Google Fonts.

### Formes, mouvements, accessibilité

- Cartes et boutons arrondis 10 à 14 px, ombres légères. Zones tactiles de 44 px minimum pour les boutons, 24 px pour les liens.
- Animations limitées à l'apparition de la mascotte et des notifications ; aucune avec `prefers-reduced-motion`.
- Aucun contenu caché en attendant le JavaScript ; l'accueil est lisible sans JavaScript.
- Tutoiement partout, phrases courtes, une action principale par page.

### Mascotte et images

- **Jaay** (kangourou, « vendre » en wolof) : `public/mascotte/*.webp`, composant `Jaay`. Prompts dans `design/mascotte-flow.md`.
- Photos de démonstration hébergées localement (`public/demo/*.webp`, WebP 900 px), crédits sur `/credits`.
- Photos des vendeurs : réduites dans le navigateur (WebP 1 200 px max) puis stockées dans Supabase Storage.

### Honnêteté des chiffres (règle absolue)

| Chiffre affiché | D'où il vient | Garde-fou |
| --- | --- | --- |
| « N personnes l'ont demandé sur WhatsApp » (fiche), « Les plus contactés cette semaine » (accueil), « Contacts WhatsApp » (vendeur) | Clics sur « Contacter » : un par personne et par jour, le vendeur exclu | Jamais appelé « commande » ou « vente » ; sur la fiche, affiché seulement à partir de 5 |
| « N produits dispo », « N boutiques ouvertes » | Comptage réel du catalogue | Boutiques de démonstration marquées « Démo » |
| « Plus que N » | Quantité saisie par le vendeur | Affiché seulement si mise à jour depuis moins de 24 h |
| « Dispo jusqu'à 14 h » | Heure saisie par le vendeur | Le produit passe tout seul en indisponible après l'heure |
| Prix barré | Ancien prix saisi | Refusé s'il n'est pas plus élevé que le prix |

Aucun faux avis, aucune fausse urgence, aucune statistique inventée. Un clic WhatsApp n'est jamais présenté comme une transaction.

## Historique des versions

- **V1** : pastel, emojis, cartes en éventail ; jugée « trop IA ».
- **V2** : mise en page de boutique classique (fond gris, blocs blancs).
- **V3** : en-tête bleu nuit et orange, DM Sans, photos.
- **V4** : Jaay, la mascotte ; accueil « Tout le campus dans une poche ».
- **Remédiation post-audit** : couleurs foncées pour le contraste, animations réduites, typographie unifiée (Fredoka + DM Sans), chiffres réels.
