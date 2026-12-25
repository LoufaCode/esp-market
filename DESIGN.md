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

« ESP » s'écrit en capitales : c'est notre école, on la voit en premier.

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
To the right of the icon, the wordmark "ESPmarket", "ESP" in capitals and "market" in lowercase, in a rounded friendly geometric font (like Fredoka or Nunito, bold):
"ESP" in deep ink (#1F1A2E) and "market" in mango-orange (#FF6B1A).
It must stay readable at 32 px and work in one single color (black on white). Centered, lots of white space, high resolution, square format.
Also show the icon alone on an orange rounded-square app tile.
```

## Le site (refonte du 18/12/2026)

Modèle : la mise en page d'Amazon (concept « Amazon brand refresh » sur Dribbble), avec notre logo, notre orange et Jaay.

- Fond blanc, photos sur gris très clair, cadres fins seulement quand ils servent à regrouper. Les couleurs sont dans `src/app/globals.css`.
- Orange = l'action principale de la page, une seule. Texte bleu nuit sur les boutons orange (plus lisible que blanc). Vert = en vente. Rouge = il en reste peu, ou annuler.
- Fredoka (la police du logo) pour les très gros titres (`.display`), DM Sans pour tout le reste.
- Accueil (24/12/2026) : une seule grande photo bord à bord (`HomeHero`, `accueil.css`) : Jaay donne la main à une vendeuse et à un acheteur sur le terrain de basket. Titre court, un bouton selon l'heure, et Jaay répond quand on le touche. Photo d'origine et cadrages : `design/accueil/`. Puis **une seule** rangée de catégories (`Rayons` : aller-retour à la première visite, une ampoule par catégorie), puis les vrais produits. Un produit n'apparaît qu'une fois sur la page. Dessous de 12 produits, pas de rangées : tout va dans le fil, qui continue quand on descend (`src/lib/vitrine.ts` : chaque boutique à son tour). Pas de faux produit ni de rayon vide pour remplir.
- Vraies photos partout. Crédits sur `/credits`.

### Ce qu'on ne fait plus (les tics des sites faits par une IA)

- Points verts qui clignotent, éléments qui flottent ou sautillent sans raison.
- Cartes dans des cartes, tout dans des boîtes, même grille partout.
- Petit texte en majuscules au-dessus de chaque titre, emojis, pastilles arrondies, rangée de trois icônes.
- Dégradés, flou, reflets sur les boutons, compteurs qui défilent. (Les boutons pleins ont une tranche et s'enfoncent : c'est un geste, pas un reflet.)
- Phrases qui expliquent ce qu'on voit déjà.
- Le piège d'après : fond crème, titres à empattements et terre cuite. C'est devenu un cliché aussi.

Tailles (mesurées sur Jumia le 19/12/2026 : photos 180 px, titres 32 px) : aucune photo cliquable sous 165 px sur ordi ni sous 105 px sur mobile, titres de section `.title` (32 px, 24 sur mobile), noms de produit 16 px. Une rangée coupée au bord dit qu'il y en a d'autres.

Bande de couleur `.band` : une seule par page au plus (bleu nuit, promos). L'orange est réservé au logo, aux boutons et aux petits repères, jamais un grand fond.

Règle du mouvement : toute l'année, l'animation répond à un geste. On défile : les blocs montent en place (`.rise`, `.rise-row`). On survole : la photo s'approche (`.zoom`), la carte se soulève (`.lift`). Seulement `transform` et `opacity`, jamais sur un formulaire ou une commande en cours.

Déco de Noël (`src/components/Noel.tsx`, `src/app/noel.css`, images `public/noel/`) : menu rouge avec objets 3D (`Objet.tsx`, `public/noel/3d/`, Fluent Emoji MIT), sac coiffé d'un bonnet, gros flocons, traîneau qui traverse l'accueil, guirlande sous le menu, catégories en boules, cadeaux à ouvrir, car rapide qui traverse au défilement. Visible en décembre et le 1er janvier, retirée toute seule. Bouton « Arrêter la neige », et rien ne bouge si l'appareil demande moins d'animations.

### Jaay a un rôle

Kangourou (« jaay » = vendre en wolof) dessiné façon car rapide : sarouel en tiaya (patchwork), bandana orange, sourire du logo sur la poche. Aucun signe religieux. Bonnet de Noël sur l'accueil en décembre, retiré tout seul après le 1er janvier (`src/lib/saison.ts`). Images dans `public/mascotte/`, prompts dans `design/mascotte-flow.md`.

| Moment | Pose |
| --- | --- |
| Accueil : il salue et propose selon l'heure | `danse`, ou `cafe` (café Touba) le matin ; `-noel` en décembre |
| Connexion, ouvrir sa boutique | `coucou` |
| Pied de page : il invite à vendre | `coucou` |
| Commande prête : il tend le sac | `sac` |
| Recherche sans résultat, page introuvable | `cherche` |
| Boutique fermée, produit épuisé | `dodo` |
| Commande envoyée | `bravo` |
| Boutique en attente de validation, pas encore de commande | `telephone` |

S'il n'a rien à dire sur un écran, il n'y est pas.

### Psychologie honnête

| Levier | Chez nous |
| --- | --- |
| Rareté | « Plus que 4 » seulement si le vendeur a indiqué son stock et qu'il en reste 5 ou moins |
| Urgence | « Jusqu'à 14 h » seulement si le vendeur l'a fixé |
| Preuve sociale | Commandes de la semaine et avis, uniquement sur des commandes récupérées |
| Ancrage | Prix barré seulement pour une vraie promo |
| Moins d'effort | « On te l'apporte » quand le vendeur se déplace, frais affichés avant d'envoyer |
| Facilité | Commander à nouveau en un geste |
| Retour | Alerte quand un produit revient, boutiques suivies, produits déjà vus |

**Aucun faux chiffre, aucune fausse rareté.**

### Jaay : pourquoi il est comme ça

- **Toujours pareil.** Même kangourou, même bandana, même poche qui sourit. On retient un personnage parce qu'on le revoit identique. Nouvelle pose oui, nouveau look non.
- **Grand sourire quand on arrive ou qu'on réussit** (accueil, connexion, commande envoyée, boutique ouverte). **Sourire léger et calme quand il y a de l'argent ou un problème** (commande, signalement, règles). Un grand sourire paraît plus chaleureux mais moins compétent (Wang et al., Journal of Consumer Research, 2017).
- **Il aide, il ne pousse pas.** Il apparaît quand la personne attend, cherche, ou vient de finir. Jamais pour presser, culpabiliser ou cacher un « non ». Pas de faux compte à rebours, pas de fausse rareté.
- **Une fois par écran.** Trop vu, un élément finit par lasser (Montoya et al., Psychological Bulletin, 2017).

## Largeur et mode nuit (24/12/2026)
- Le site va presque d'un bord à l'autre : `--side` (marge, 16 px sur téléphone, 24 px sur PC) et `--page` (largeur maximale) dans `globals.css`. Seuls les textes longs et les formulaires restent étroits.
- Mode nuit : `src/lib/theme.ts` (nuit si l'appareil est en sombre, ou de 19 h à 7 h ; le bouton Jour / Nuit du menu a le dernier mot) et `src/app/nuit.css`. Fonds : `bg-paper` / `bg-page`, jamais `bg-white`. Bordure de ce qui est choisi : `border-select`. Grands aplats : `tone-yellow` / `tone-peach`. `text-navy` seulement sur une couleur vive.
- Photo d'accueil : une version jour et une version nuit, avec bonnets pendant Noël (`isNoel`). Cadrages : `design/accueil/cadrages-variantes.py`.
- Film (`Film.tsx`) : le lecteur vertical au milieu de quatre moments ; toucher un moment lance la vidéo à cet endroit.

## Vidéo et ton de Jaay (24/12/2026)

- Une seule vidéo, jamais entourée de vignettes qui ressemblent à d'autres vidéos. Cadre à ampoules, rayons derrière, Jaay à côté qui commente (`LINES` dans `Film.tsx`).
- Jaay est insolent : il s'agace quand on cherche ou achète ailleurs. On vise des habitudes, jamais une personne.
- On parle à toute l'ESP : écrire « à l'ESP », pas « sur le campus ».
- À Noël, le car ferme la page d'accueil : pas d'autres sapins en dessous.

## Espace admin (25/12/2026)

`src/app/admin/page.tsx` et `src/components/admin/`. Six onglets gardés dans l'adresse (`#boutiques`). « Aujourd'hui » dit ce qu'il faut faire avant de montrer des chiffres. Seule page où l'orange et le jaune remplissent des blocs. Les questions se posent dans la page (`useAsk`), avec des réponses toutes prêtes. Nom, numéro et e-mail des vendeurs viennent de `admin_pulse()` et ne sortent nulle part ailleurs.
