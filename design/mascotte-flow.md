# La mascotte d'ESP Market : prompts Google Flow

## L'idée

**Un kangourou, parce que la poche, c'est le panier.** Un kangourou garde tout sur lui, dans sa poche : exactement ce qu'on veut dire. Tout ce que le campus vend tient dans une poche, et on te l'apporte en main propre.

Ce qui le rend reconnaissable au premier coup d'œil (à garder sur TOUTES les images) :
1. **Un vrai kangourou roux**, photoréaliste, pas un dessin animé. C'est ce qui donne le côté « pro » de ta référence CozyPaws (vrais animaux détourés).
2. **Sa poche sourit** : deux points et un sourire brodés en fil orange sur le bord de la poche, comme notre logo (le sac qui sourit). C'est LA signature.
3. **Un bandana orange** (#FF6B1A) noué autour du cou, avec un petit badge rond bleu nuit marqué « ESP ».
4. **Des produits du campus qui dépassent de la poche** : un madd, une petite bouteille de bissap, une calculatrice, un téléphone.

Nom proposé : **Jaay** (« vendre » en wolof). Court, facile à crier dans un amphi, et ça raconte ce que fait le site. Autres idées : *Kangou*, *Poche*, *Mbokk* (« le pote »).

## Comment générer (même méthode que pour le hibou de The Crusher)

1. Ouvre **Google Flow**, choisis **Nano Banana Pro** (image).
2. Génère d'abord la **planche de personnage** (prompt 0), format 16:9. Garde la meilleure.
3. Pour chaque pose : ajoute la planche comme **ingrédient / image de référence**, puis colle le prompt de la pose. Format **1:1**. Ça garde le même kangourou partout.
4. Fond **blanc uni** demandé partout : je détoure ensuite les images pour les poser sur le site.
5. Mets les fichiers dans `public/mascotte/` avec les noms indiqués (ou envoie-les-moi, je m'en occupe).

Si le texte « ESP » sort déformé, ce n'est pas grave : je peux le refaire proprement sur le site.

---

## 0. Planche de personnage (à faire en premier) · 16:9 · `planche.png`

```
Photorealistic character reference sheet of one friendly red kangaroo mascot, shown three times side by side: front view standing, three-quarter view, and a close-up portrait. Warm reddish-brown fur, cream-colored belly and chest, large expressive amber-brown eyes, soft friendly expression with a slight smile, ears up. It wears a bright orange bandana (#FF6B1A) knotted around its neck with a small round navy-blue badge printed with the white letters "ESP". The edge of its belly pouch has a cute smiling face embroidered in orange thread: two small dots for eyes and a curved smile, like a happy shopping bag. Small campus products peek out of the pouch: a round orange madd fruit, a small glass bottle of deep red hibiscus juice, and a scientific calculator. Studio photography, soft diffused light, ultra detailed fur, sharp focus, isolated on a plain pure white background, no shadow on the background, no text other than "ESP".
```

## 1. Héros de l'accueil : il dépasse d'un comptoir · 1:1 · `hero.png`

C'est l'image centrale, comme le golden retriever de ta référence : il regarde l'objectif, les pattes posées sur un rebord.

```
Use the kangaroo from the reference image. Photorealistic front view of the friendly red kangaroo mascot peeking over the top edge of a flat counter, only its head, shoulders, front paws and the top of its belly pouch visible above the edge. Both front paws rest on the edge, fingers slightly curled over it. It looks straight into the camera with a warm, curious, happy expression. Orange bandana with the round navy "ESP" badge. The orange embroidered smiling face is visible on the pouch, with a madd fruit, a small bottle of red hibiscus juice and a calculator peeking out. The counter edge is a perfectly straight horizontal line across the bottom of the image. Studio lighting, ultra detailed fur, isolated on a plain pure white background.
```

## 2. Il fait coucou (page « Vendre ») · 1:1 · `coucou.png`

```
Use the kangaroo from the reference image. Photorealistic full-body photo of the friendly red kangaroo mascot standing upright and waving hello with one front paw raised, big welcoming smile, slight head tilt. Orange bandana with the round navy "ESP" badge, orange embroidered smiling face on the pouch, a few campus products peeking out of the pouch. Studio lighting, ultra detailed fur, isolated on a plain pure white background, soft contact shadow under the feet only.
```

## 3. Il commande sur son téléphone (fiche produit) · 1:1 · `telephone.png`

```
Use the kangaroo from the reference image. Photorealistic photo of the friendly red kangaroo mascot holding a smartphone in both front paws and showing the screen to the camera. The screen shows a simple green chat conversation with one message bubble and a small product photo. Happy, proud expression. Orange bandana with the round navy "ESP" badge, orange embroidered smiling face on the pouch. Studio lighting, ultra detailed fur, isolated on a plain pure white background.
```

## 4. Il cherche, perplexe (aucun résultat) · 1:1 · `cherche.png`

```
Use the kangaroo from the reference image. Photorealistic photo of the friendly red kangaroo mascot holding a large magnifying glass up to one eye, the eye looks comically big through the lens, one ear tilted, curious puzzled expression. Its belly pouch is empty and slightly open, with the orange embroidered smiling face on its edge. Orange bandana with the round navy "ESP" badge. Studio lighting, ultra detailed fur, isolated on a plain pure white background.
```

## 5. Il dort (boutique fermée, rien de dispo) · 1:1 · `dodo.png`

```
Use the kangaroo from the reference image. Photorealistic photo of the friendly red kangaroo mascot curled up asleep, sitting on its tail with its head resting on its folded front paws, eyes peacefully closed, calm and cute. A small hand-written cardboard sign leaning against it reads "Fermé". Orange bandana with the round navy "ESP" badge, orange embroidered smiling face on the pouch. Soft warm evening light, ultra detailed fur, isolated on a plain pure white background.
```

## 6. Il saute de joie (boutique créée, produit en vente) · 1:1 · `bravo.png`

```
Use the kangaroo from the reference image. Photorealistic action photo of the friendly red kangaroo mascot mid-jump, all four feet off the ground, front paws raised in celebration, huge joyful open-mouth smile, ears up. Small campus products are bouncing out of its pouch in the air around it: a madd fruit, a bottle of red hibiscus juice, a notebook, a calculator. Orange bandana with the round navy "ESP" badge, orange embroidered smiling face on the pouch. Frozen motion, studio lighting, ultra detailed fur, isolated on a plain pure white background.
```

## 7. Le petit dans la poche (bonus, pour les coins de page) · 1:1 · `petit.png`

Le bébé kangourou sort la tête de la poche et tend un produit : parfait pour « Me prévenir » ou les cartes de catégories.

```
Use the kangaroo from the reference image. Photorealistic close-up of the belly pouch of the red kangaroo mascot with the orange embroidered smiling face on its edge. A tiny adorable baby kangaroo (joey) pokes its head and two little paws out of the pouch, holding up a small bottle of red hibiscus juice towards the camera, big shiny eyes, curious expression. Only the pouch area and the joey are in frame. Studio lighting, ultra detailed fur, isolated on a plain pure white background.
```

---

## Où il apparaîtra sur le site

| Image | Endroit |
| --- | --- |
| `hero.png` | Haut de l'accueil, au centre, posé sur la carte bleu nuit « Commander » (composition façon CozyPaws : gros titre derrière lui, deux cartes chiffres de chaque côté) |
| `coucou.png` | Page « Vendre », à côté de « Ouvre ta boutique » |
| `telephone.png` | Fiche produit, encart « Comment ça marche » |
| `cherche.png` | Recherche sans résultat |
| `dodo.png` | Boutique fermée, page « Mes suivis » vide |
| `bravo.png` | Boutique créée, produit mis en vente |
| `petit.png` | Bouton « Me prévenir », bas de l'accueil |

---

# Version 2 : Jaay sourit vraiment

On garde le même Jaay. On change seulement le visage : joues remontées, yeux qui sourient, bouche ouverte. Dans Flow (Nano Banana Pro), format 1:1, mets l'image indiquée en référence.

## A. Accueil, il salue · référence `design/mascotte/coucou.jpg`

```
Edit the reference photo. Keep the exact same kangaroo, pose, framing, orange bandana, navy "ESP" badge, pouch with the embroidered smile and products. Change only the face: a wide, joyful, open-mouth smile with the corners of the mouth clearly raised, lifted cheeks, bright eyes slightly squeezed by the smile, looking straight at the camera as if greeting a friend. Natural photorealistic animal anatomy, no human teeth, no cartoon look. Plain pure white background.
```

## B. Vendre et aide, sourire calme · référence `design/mascotte/hero-1.jpg`

```
Edit the reference photo. Keep the exact same kangaroo, pose, framing, orange bandana, navy "ESP" badge, pouch with the embroidered smile and products. Change only the face: a gentle closed-mouth smile with clearly raised mouth corners, soft lifted cheeks, relaxed kind eyes looking at the camera. Natural photorealistic animal anatomy, no cartoon look. Plain pure white background.
```

## C. Suivi de commande, il tend le produit (nouvelle pose) · référence `design/mascotte/planche.jpg`

```
Use the kangaroo from the reference image. Photorealistic photo of the same kangaroo leaning slightly forward and handing a small kraft paper bag to the camera with both front paws, warm open smile with raised cheeks, kind eyes. Orange bandana with the round navy "ESP" badge, orange embroidered smiling face on the pouch. Studio lighting, ultra detailed fur, isolated on a plain pure white background.
```

# Version 3 (en ligne) : Jaay dessiné, façon car rapide

Remplace les versions photoréalistes ci-dessus. Style : dessin peint à la main comme sur les cars rapides, contours foncés, couleurs franches ; sarouel en tiaya (patchwork), bandana orange, badge ESP, poche qui sourit. Pas de signe religieux.
Originaux dans `design/mascotte/dessin/`, versions détourées dans `public/mascotte/` : danse, danse-noel, cafe, cafe-noel, coucou, sac, cherche, dodo, telephone, bravo. Nouvelle pose : donner un original en référence et ne demander que le changement de pose, sur fond uni.

# Noël

Sapin et cadeaux : faits sur Flow (`design/noel/`), fond magenta uni pour le détourage. Le car rapide du site est dessiné en code ; pour un car peint comme Jaay, lancer ceci avec `design/mascotte/dessin/danse-noel` en référence, format 16:9 :

```
Same hand-painted Senegalese "car rapide" folk art style, dark outlines and flat bold colours as the reference. A full side view of a car rapide minibus facing right, blue lower half, yellow upper half, painted flowers and geometric borders, the words "ESP MARKET" on the side, no religious words or symbols. A decorated Christmas tree and wrapped gifts tied on the roof rack, some snow on the roof. The same kangaroo with a Santa hat leans out of the front window and waves. Whole vehicle visible, nothing cropped, isolated on a plain flat magenta #FF00FF background, no ground shadow.
```
