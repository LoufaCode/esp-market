# ESP Market v2 : audit, corrections et preuves

Base d'essai en mémoire (vraies migrations), Chromium, 27 décembre 2026. Aucun test n'a touché la production.

Rejouer les preuves :

```
npm run lint && npm run typecheck && npm test && npm run build
npm run test:navigateur
```

`npm test` : 78 tests. `npm run test:navigateur` : 17 tests. La CI lance les deux à chaque PR.

## Anomalies corrigées

| Id | Priorité | Observé au départ | Cause | Correction | Preuve | Statut |
|---|---|---|---|---|---|---|
| V2-01 | P0 | Panneau des filtres : 51 éléments dépassaient, jusqu'à 83 px, avec un nom de boutique long | Colonne de grille sans minimum | `minmax(0,1fr)`, compteurs qui ne rétrécissent pas | UI-04 : 0 élément dehors à 320, 390, 1024 et 1280 px | corrigé |
| V2-02 | P0 | Réseau coupé puis renvoi : deux commandes possibles | Aucun identifiant d'envoi | Clé unique par commande identique (`0024`) | ORDER-06, « commande envoyée deux fois » | corrigé, migration à appliquer |
| V2-03 | P0 | Prix « Dès » affiché comme un total définitif | Le prix de départ n'était pas gardé dans la commande | « 1 300 FCFA minimum » partout, message WhatsApp compris | ORDER-01 | corrigé, migration à appliquer |
| V2-04 | P0 | Le prix final n'avait pas l'accord du client | Aucune étape prévue | Proposition, puis accord ou refus du client | ORDER-02 | corrigé, migration à appliquer |
| V2-05 | P1 | Lieu de remise libre pour « J'apporte » | Non vérifié par la base | Refus d'un lieu hors de la liste du vendeur | « lieu de remise » | corrigé, migration à appliquer |
| V2-06 | P1 | « crepes » trouvait aussi « crème » | Tolérance d'une lettre trop large | Exact d'abord, faute de frappe seulement sans résultat | CAT-01, `recherche.test.mjs` | corrigé |
| V2-07 | P1 | Minimum plus haut que le maximum : inversé en silence | Échange automatique | Message clair, saisie gardée, adresse inchangée | CAT-02 | corrigé |
| V2-08 | P1 | Un motif de signalement choisi d'avance | Première option par défaut | « Choisir un motif », obligatoire ; pas deux fois le même jour | TRUST-01 | corrigé |
| V2-09 | P1 | Changer d'option ajoutait une quantité | Chaque option comptait à part | La quantité suit l'option choisie | PRODUCT-02 | corrigé |
| V2-10 | P1 | Refus d'une commande dans une fenêtre du navigateur | `prompt()` | Formulaire dans la page, avec motif | Lecture du code, pas de test navigateur | corrigé |
| V2-11 | P1 | « Tes données » disait que seul l'acheteur voyait le numéro du vendeur | Texte plus vieux que `shop_contact` | Texte et aide alignés sur le code | Lecture du code | corrigé, à relire par l'équipe |
| V2-12 | P1 | Formulaires vendeur trop larges à 320 px | Grilles sans minimum | `minmax(0,1fr)` | UI-02 | corrigé |
| V2-13 | P2 | Photo cassée : icône du navigateur | Pas d'image de secours | Case neutre avec texte lu à voix haute | PRODUCT-02 | corrigé |
| V2-14 | P2 | DESCAF proposé dans tous les départements | Liste unique | Classes selon le département, case vidée si incompatible | SELL-01 | corrigé |
| V2-15 | P2 | Le bouton WhatsApp recouvrait les liens légaux | Toujours affiché en bas | Caché quand le pied de page est visible | UI-03 | corrigé |
| V2-16 | P2 | Carrousel sans pause | Absent | Bouton pause, caché si le mouvement est réduit | Capture | corrigé |
| V2-17 | P2 | Étoiles muettes pour un lecteur d'écran, petits liens, noms qui ne correspondaient pas au texte | ARIA incorrect | Corrigé un par un | A11Y-01 | corrigé |
| V2-18 | P2 | Accueil mobile : 749 Ko d'images avant la fin du chargement | Diapos cachées chargées avec la grande photo | Elles attendent la fin du chargement | PERF-01 | corrigé |
| V2-19 | P3 | Pages privées sans « noindex », pas d'adresse de référence | Absent | Titre, description, `canonical`, `noindex` | Lecture du HTML servi | corrigé |
| V2-20 | P3 | Pas d'en-tête HSTS dans le code | Laissé à l'hébergeur | Ajouté | Lecture des en-têtes servis | corrigé |

## Recette

| Id | Résultat | Preuve, ou réserve |
|---|---|---|
| UI-01, UI-02 | réussi | 26 pages × 10 tailles (320 à 1920 px, plus 844 × 390 en paysage) × 2 thèmes : 0 débordement |
| UI-03, UI-04, UI-06, UI-07 | réussi | Tests navigateur du même nom |
| UI-05, UI-08 | réussi en partie | Choix vérifiés un par un dans le tableau plus bas ; listes ouvertes dessinées par le système, non capturées |
| UI-09 | réussi en partie | Jour et nuit testés avec le thème de Noël. Le thème ordinaire n'a pas été rejoué : la date le choisit |
| UI-10 | réussi en partie | Texte à 200 % sur accueil, catalogue et fiche ; tests faits en mouvement réduit |
| CAT-01 à CAT-05 | réussi | Tests navigateur et `recherche.test.mjs` |
| PRODUCT-01, PRODUCT-02 | réussi | `recherche.test.mjs`, test navigateur |
| ORDER-01, 02, 03, 05, 06 | réussi | Tests navigateur du même nom |
| ORDER-04 | réussi en partie | Dernier stock et prix changé testés dans la base ; deux clients à la même seconde non rejoués (base d'essai à une seule connexion) |
| SELL-01 | réussi | Test navigateur |
| SELL-02, SELL-03 | réussi en partie | Droits, photos, stock et options testés dans la base ; pages contrôlées à toutes les tailles ; publication complète non rejouée dans le navigateur |
| TRUST-01, TRUST-02 | réussi | Test navigateur ; « suivi », « faux avis » dans la base |
| AUTH-01 | réussi en partie | Retour, adresse étrangère refusée, pages privées. Google réel et session expirée non testés |
| SEC-01, SEC-02, SEC-03 | réussi | 20 tests de droits et d'attaque dans la base. Configuration de production non vérifiée |
| HELP-01 | réussi avec réserve | Pages et liens contrôlés ; validation juridique en attente |
| PERF-01 | réussi | Tableau plus bas |
| A11Y-01 | réussi | axe WCAG 2.0 à 2.2 A et AA, 26 pages, 390 et 1280 px : 0 problème critique ou sérieux, sauf le logotype exempté. Aucun lecteur d'écran réel essayé |
| SEO-01 | réussi | HTML servi. Aperçu WhatsApp réel non essayé |
| DATA-01 | réussi en local | Migration et retour arrière testés avec des commandes existantes. Pas de préproduction disponible |
| BUILD-01 | réussi | Lint, types, 78 tests, build, 0 vulnérabilité connue |

Tests qui ont échoué en route : 5 parcours sur 12 au premier passage, puis 1, puis 0. Les causes réelles sont V2-12, V2-13 et V2-17. Les autres venaient des tests eux-mêmes (texte d'une photo volontairement cassée, ligne ambiguë, pastille de développement de Next).

## Vitesse

Laboratoire, build de production sans catalogue, 360 px, réseau 1,6 Mbit/s et 150 ms, processeur ralenti 4 fois, médiane de 3. Ce ne sont pas des mesures de terrain.

| Page | | FCP | LCP | CLS | JavaScript | Images | Total |
|---|---|---|---|---|---|---|---|
| Accueil | avant | 1,56 s | 4,48 s | 0 | 260 Ko | 749 Ko | 1 139 Ko |
| Accueil | après | 1,58 s | 4,18 s | 0 | 258 Ko | 412 Ko | 791 Ko |
| Catalogue | avant | 1,16 s | 1,16 s | 0 | 252 Ko | 98 Ko | 447 Ko |
| Catalogue | après | 1,16 s | 1,16 s | 0 | 254 Ko | 98 Ko | 448 Ko |
| Aide | avant | 1,45 s | 1,82 s | 0 | 249 Ko | 312 Ko | 662 Ko |
| Aide | après | 1,54 s | 1,82 s | 0 | 251 Ko | 313 Ko | 665 Ko |

Les poids s'arrêtent 0,7 s après le chargement : les deux images reportées arrivent ensuite. **Réserve** : le LCP de l'accueil reste au-dessus des 2,5 s conseillées sur ce réseau. La fiche produit n'a pas été mesurée : le build local n'a pas de catalogue. Le premier produit de l'accueil est à 1 068 px au lieu de 1 136 (360 px), et à 1 058 au lieu de 1 223 (1280 px).

## Inventaire des contrôles

| Route | Contrôle | État de départ et règle |
|---|---|---|
| `/recherche` | Tri (liste) | « Les plus demandés » ; valeur inconnue ignorée |
| `/recherche` | Rayons, boutiques, dispo, paiement | Compteurs réels ; rien de coché |
| `/recherche` | Minimum, maximum | Vides ; erreur à côté des cases |
| `/recherche` (mobile) | Tiroir « Filtrer » | Focus gardé, Échap, retour au bouton |
| Commande | Option (choix unique) | Rien de choisi ; envoi bloqué tant qu'il manque |
| Commande | Retrait ou livraison (choix unique), lieu (liste) | Lieux du vendeur seulement |
| Commande | « Ajouter autre chose » (dépliant) | Fermé |
| Signaler | Motif (liste) | « Choisir un motif », obligatoire |
| `/vendeur` ouverture | Département (liste), classe (suggestions) | Vides ; classes selon le département |
| `/vendeur`, `/vendeur/boutique` | Paiement (cases), règles (case) | Rien de coché à l'ouverture |
| `/vendeur` | Boutique ouverte (interrupteur) | État réel |
| `/vendeur` | Motif de refus (liste), commandes passées (dépliant) | Motif obligatoire |
| `/vendeur/boutique` | Couleurs, couleur libre | Couleur actuelle annoncée |
| `/vendeur/produit/*` | Rayon (choix unique), prix de départ (case), plus d'options (dépliant) | Rayon vide à la création |
| `/avis` | Type de message (choix unique) | Existant, inchangé |
| `/aide` | Questions (dépliants) | Fermées |
| `/admin` | Tri des comptes (liste), détails (dépliant), confirmation (fenêtre) | Existant, inchangé |

## À valider par l'équipe ou un juriste

Rien de tout cela n'a été publié comme acquis.

1. Déclaration à la CDP et mentions liées (loi 2008-12 et son décret d'application, à vérifier avec un juriste).
2. Le numéro d'un vendeur visible par toute personne connectée (20 boutiques par jour) : choix à confirmer.
3. Accord écrit de l'ESP pour l'usage de son nom. Le site dit « sans lien officiel ».
4. Responsable de publication et durée de garde des données.

## Reporté, et pourquoi

| Idée | Raison |
|---|---|
| Rangées « petits budgets » ou « repas du jour » | Trop peu de produits en ligne : elles seraient vides ou répétées |
| Réservation de créneaux, points de remise partagés | Nouvelle fonction importante, à décider avec les vendeurs |
| CSP sans `unsafe-inline` | Oblige à rendre chaque page à la demande, donc plus lente. À peser |
| Comparaison automatique d'images | Le thème change avec la date ; les mesures de débordement couvrent déjà les cassures |
| Vérification « étudiant de l'ESP » | Dépend d'une décision de l'équipe et de l'école |
