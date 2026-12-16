# Remédiation post-audit — suivi des 47 anomalies

Audit de référence : commit `eef389bc8c23b3b0b132ad8a796283ca59539e4a` (note 39/100, 47 anomalies :
2 P0, 9 P1, 17 P2, 13 P3, 6 P4). Les identifiants d'origine sont conservés ; aucun constat n'a été fusionné ni retiré.

**Statuts**
- **Corrigé — test** : correction vérifiée par un test automatisé qui tourne en CI.
- **Corrigé — code** : correction vérifiée par lecture du code ou par une mesure ponctuelle, sans test dédié.
- **Partiel** : une partie est faite ; ce qui reste est indiqué.
- **Bloqué** : dépend d'une décision ou d'un accès humain ; ce qui a été préparé est indiqué.

Fichiers de tests : `tests/unit/` (U), `tests/db/permissions.test.ts` (DB), `tests/e2e/` (E2E).

| ID | Gravité | Anomalie (résumé) | Statut | Ce qui a été fait | Preuve |
| --- | --- | --- | --- | --- | --- |
| AN-001 | P0 | Aucune authentification vendeur | Corrigé — test | Supabase Auth par e-mail et code à 6 chiffres ; sessions rafraîchies par `proxy.ts` ; choix libre d'une boutique supprimé ; propriétaire imposé par la base ; actions serveur et RLS contrôlent chaque opération ; rôles user/admin ; suspension appliquée en base | DB « isolation entre vendeurs », « administration », « suspension » ; E2E connexion par code réelle, vendeur sans accès admin, pages privées, déconnexion |
| AN-002 | P0 | Aucune persistance partagée | Corrigé — test | Postgres Supabase (boutiques, produits, suivis, alertes, notifications, demandes, signalements, journal) | E2E : boutique créée par un compte, validée par un autre, visible par un visiteur |
| AN-003 | P1 | « Réinitialiser la démo » destructeur | Corrigé — code | Bouton et stockage local supprimés | `src/lib/store.ts` supprimé |
| AN-004 | P1 | Photos en localStorage | Corrigé — test | Photos réduites (WebP 1 200 px) puis envoyées dans Supabase Storage, un dossier par compte, 3 Mo max, 60 envois/jour | DB dépôt dans son dossier / refus dans celui d'un autre ; E2E publication avec photo |
| AN-005 | P1 | Photos de démo en hotlink | Corrigé — code | 36 photos hébergées localement en WebP (1 Mo au total) | `public/demo/` |
| AN-006 | P1 | Chiffres de démo présentés comme réels | Corrigé — test | Compteurs à zéro au départ, chiffres calculés sur les vraies données, bandeau « Version de démonstration », badge « Démo » | E2E accueil (bandeau, aucune « commande ») |
| AN-007 | P2 | « Commandes » = clics | Corrigé — code | Libellés « contacts WhatsApp (clics, pas des ventes) » ; « Les plus contactés cette semaine » | `src/app/vendeur/page.tsx`, `DESIGN.md` |
| AN-008 | P2 | Compteurs manipulables | Corrigé — test | Comptage côté serveur : une fois par personne et par jour, vendeur exclu, 300 événements/h max, fonctions non appelables depuis le navigateur, contrôle d'origine sur l'API | DB « compteurs honnêtes », « compteurs ne peuvent pas être appelés directement » ; E2E API refuse un autre site |
| AN-009 | P1 | Alertes limitées à un appareil | Corrigé — test | Alertes et notifications en base ; déclencheur au retour du produit | DB « Me prévenir sur un autre appareil » |
| AN-010 | P1 | Ni signalement ni modération | Corrigé — test | Signalements (6 motifs, 1 ouvert par cible, 10/jour), espace `/admin` (boutiques, signalements, comptes, annonces, demandes, journal, réglages), toutes les actions journalisées et notifiées avec motif | DB « signalements », « administration » ; E2E signalement puis traitement, 8 pages admin |
| AN-011 | P1 | Aucune vérification ESP ni du numéro | Partiel | Boutique en attente jusqu'à validation admin ou e-mail d'un domaine autorisé (réglable) ; demande de vérification manuelle ; numéro validé (format) | Reste : domaines officiels de l'ESP à confirmer ; vérification du numéro WhatsApp par code (choix et coût du fournisseur) |
| AN-012 | P2 | Validation WhatsApp faible | Corrigé — test | libphonenumber, normalisation +221/00221, affichage national à l'édition, contrainte en base | U « numéros WhatsApp » |
| AN-013 | P3 | Prix sans plafond | Corrigé — test | 5 à 1 000 000 FCFA, confirmation au-delà de 100 000, ancien prix plus élevé, contraintes en base | U « prix » ; DB « le prix est borné » ; E2E prix 2 refusé |
| AN-014 | P1 | Pas de contenu serveur ni Open Graph | Corrigé — test | Fiches et vitrines rendues côté serveur, Open Graph, URL canonique, image | E2E aperçu WhatsApp complet dans le `<head>` |
| AN-015 | P3 | Soft 404 | Partiel | `notFound()` serveur + `noindex` | E2E « produit inexistant » ; reste : le code HTTP reste 200 car la page est envoyée en flux (comportement documenté de Next.js) |
| AN-016 | P2 | Contenu masqué sans JavaScript | Corrigé — test | Effets de révélation supprimés ; accueil pré-rendu dans le HTML | E2E « accueil lisible sans JavaScript » |
| AN-017 | P2 | CLS et LCP mobiles | Corrigé — code | En-tête stable, squelettes à la bonne hauteur, catalogue de l'accueil en cache, polices locales | Lighthouse 12.8.2 mobile (labo), voir ci-dessous |
| AN-018 | P2 | Images non optimisées | Corrigé — code | `next/image` (AVIF/WebP, tailles adaptées), photos locales | Poids de l'accueil : 2 125 Ko → 323 Ko (Lighthouse) |
| AN-019 | P2 | En-têtes de sécurité absents | Corrigé — test | CSP, anti-iframe, nosniff, Referrer-Policy, Permissions-Policy, COOP, HSTS en HTTPS, `X-Powered-By` retiré | E2E « en-têtes de sécurité » ; limite : `'unsafe-inline'` pour les scripts (rendu en flux de Next.js) |
| AN-020 | P2 | Champs sans label | Corrigé — test | Composant `Field` (label relié, aide et erreur décrites) | E2E axe WCAG 2.2 AA, 7 pages × 2 formats : 0 violation grave |
| AN-021 | P2 | Contrastes insuffisants | Corrigé — test | Orange foncé pour les boutons, gris lisible, couleur de pastille calculée | idem |
| AN-022 | P2 | Liens d'en-tête sans nom | Corrigé — test | Textes accessibles sur mobile, nom du logo cohérent avec le texte visible | idem |
| AN-023 | P3 | Défauts d'accessibilité secondaires | Corrigé — test | Lien d'évitement, titres, régions nommées, cibles ≥ 24 px, `prefers-reduced-motion` | idem ; reste : test manuel avec un lecteur d'écran |
| AN-024 | P3 | robots, sitemap, manifest | Corrigé — test | `robots.ts` (pages privées exclues), `sitemap.ts` (hors démo), `manifest.ts`, métadonnées par page | E2E robots.txt |
| AN-025 | P4 | Pas de PWA ni hors connexion | Corrigé — test | Manifeste, icônes, service worker (pages publiques déjà vues), page « Pas de connexion », bandeau et nouvelle tentative automatique | E2E « hors connexion » |
| AN-026 | P3 | Tuiles liées à des identifiants de démo | Corrigé — code | Tuiles construites à partir des vrais produits | `src/app/page.tsx` |
| AN-027 | P3 | Rangées incohérentes | Corrigé — code | Rangées filtrées sur « disponible maintenant », tendances sur 7 jours | `src/app/page.tsx` |
| AN-028 | P3 | Recherche limitée | Corrigé — test | Recherche en base : accents, pluriels, fautes (trigrammes), synonymes wolof ; filtres catégorie, prix max, dispo ; tri ; pagination | E2E bouye, fatayas, chargeurr |
| AN-029 | P4 | Catégorie inconnue | Corrigé — test | Message explicite, tous les produits affichés | E2E « catégorie inconnue » |
| AN-030 | P3 | Partage trompeur | Corrigé — code | Partage natif, puis copie vérifiée, puis lien à copier à la main | `src/components/ShareButton.tsx` |
| AN-031 | P2 | Pas de suppression | Corrigé — test | Fermeture de boutique (masquée tout de suite, purge à 30 jours), suppression du compte et des photos | DB « fermeture de boutique » ; reste : pas de test automatisé de la suppression de compte |
| AN-032 | P1 | Ni CGU ni confidentialité | Partiel | Pages `/conditions`, `/confidentialite`, `/mentions-legales`, consentement à l'ouverture d'une boutique, conseils de sécurité | Reste : validation par un juriste, démarches auprès de la CDP |
| AN-033 | P4 | Encart « Bientôt » non fonctionnel | Corrigé — code | Retiré | `src/app/vendeur/page.tsx` |
| AN-034 | P3 | Lecture non validée | Corrigé — code | Plus de stockage local ; entrées validées par Zod côté serveur | `src/lib/validation.ts` |
| AN-035 | P4 | Identifiants générés côté client | Corrigé — code | UUID générés par la base ; slug unique vérifié côté serveur, stable au renommage | `src/app/actions/shop.ts` |
| AN-036 | P4 | Documentation de design contradictoire | Corrigé — code | `DESIGN.md` : une référence à jour (couleurs, polices, règles), historique résumé | `DESIGN.md` |
| AN-037 | P3 | Licence absente, crédits approximatifs | Partiel | Crédits par photo avec licence et lien source | Bloqué : choix de la licence (porteur) ; noms des photographes Pexels non récupérables automatiquement (site inaccessible au robot) |
| AN-038 | P2 | Aucun test ni CI | Corrigé — test | 45 tests unitaires, 32 tests de permissions, 62 tests E2E (31 scénarios × mobile et ordinateur pour une partie), CI GitHub Actions | `.github/workflows/ci.yml` |
| AN-039 | P2 | Nom « ESP » sans autorisation | Bloqué | Mention « pas un service officiel de l'ESP » dans le pied de page et les mentions légales | Décision de la direction de l'ESP |
| AN-040 | P2 | « Dispo jusqu'à 14 h » n'expire pas | Corrigé — test | Heure limite stockée en date/heure (Dakar) et appliquée partout | U « disponible maintenant », « heures de Dakar » |
| AN-041 | P3 | Stock jamais décrémenté | Corrigé — test | Bouton « 1 vendu », stock à 0 = indisponible, « Plus que N » seulement si mis à jour depuis moins de 24 h | U « stock bas » ; DB « stock à zéro » |
| AN-042 | P2 | Premier écran mobile sans produit | Corrigé — code | En-tête d'accueil compact sur téléphone, « Disponible maintenant » juste dessous | Capture 390 × 844 |
| AN-043 | P3 | Animations et signaux « gabarit » | Corrigé — code | Reflets, parallaxe, compteurs animés, apparitions au défilement supprimés | `src/app/globals.css` |
| AN-044 | P4 | Code mort | Corrigé — code | Fichiers et classes inutilisés supprimés ; lint sans avertissement | `npm run lint` |
| AN-045 | P2 | Aucune limite anti-spam | Corrigé — test | Limites en base : 6 codes / 10 min / IP, 3 boutiques/jour, 40 produits/jour, 10 signalements/jour, 5 demandes/jour, 60 photos/jour | Constaté pendant les tests E2E (limite des codes atteinte) ; reste en option : captcha |
| AN-046 | P3 | Formulaires sans messages | Corrigé — test | Erreurs sous chaque champ, messages de succès, notifications | E2E consentement manquant, prix refusé |
| AN-047 | P2 | Dépendance à un seul compte | Partiel | Guide d'exploitation, CI, administration utilisable sans développeur, deux admins minimum recommandés | `docs/EXPLOITATION.md` ; reste : actions humaines (organisation GitHub, accès partagés) |

## Défauts trouvés pendant la remédiation (et corrigés)

Les tests écrits pendant ce travail ont révélé des erreurs dans le nouveau code, corrigées avant livraison :

1. Le dépôt de photos était refusé à **tous** les vendeurs (règle de stockage sans droit d'exécution sur la limite de fréquence).
2. La page « Boutiques » de l'administration ne chargeait pas (relation ambiguë boutiques ↔ profils).
3. Sur téléphone, la page d'accueil s'élargissait à 1 357 px (texte pour lecteur d'écran sorti d'un carrousel).
4. Décalage de mise en page de 0,87 sur la recherche (version provisoire de l'en-tête trop courte).
5. Le service worker n'enregistrait aucune page (copie de la réponse trop tardive).
6. Masquer une annonce ou suspendre un compte ne prévenait pas la personne concernée (ajout des notifications avec motif).

## Mesures de performance (laboratoire, pas de données de terrain)

Lighthouse 12.8.2, profil mobile par défaut (Moto G Power simulé, réseau 4G lent simulé), build de production
local et base Supabase locale. Valeurs d'une seule exécution par page ; elles varient de quelques points d'une exécution à l'autre.

| Page | Avant (audit) | Après |
| --- | --- | --- |
| Accueil | Perf 85, LCP 3,8 s, CLS 0,104, 2 125 Ko | Perf 91, LCP 3,3 s, CLS 0,001, 323 Ko |
| Fiche produit | Perf 64, LCP 4,7 s, CLS 0,342, 1 081 Ko | Perf 89, LCP 3,6 s, CLS 0,001, 409 Ko |
| Recherche | Perf 68, LCP 4,0 s, CLS 0,342, 1 295 Ko | Perf 98, LCP 2,2 s, CLS 0,001, 281 Ko |
| Espace vendeur | Perf 93, LCP 3,2 s, CLS 0,057, 375 Ko | Perf 92, LCP 3,3 s, CLS 0,001, 274 Ko |

Accessibilité Lighthouse : 99 à 100 sur ces pages. Le « meta description manquant » signalé par Lighthouse
sur la fiche produit vient de son agent utilisateur : les robots d'aperçu (WhatsApp, Google…) reçoivent bien
toutes les métadonnées dans le `<head>` (vérifié par test).

## Limites connues

- Le code HTTP d'une page introuvable reste 200 (avec `noindex`) parce que la réponse est envoyée en flux.
- La CSP autorise les scripts en ligne (`'unsafe-inline'`), nécessaires au rendu en flux sans nonce.
- Une personne connectée sur deux appareils compte pour deux contacts par jour (empreinte par appareil).
- Le cache de l'accueil a une minute de retard au plus sur l'expiration des « dispo jusqu'à » ; toute modification d'un vendeur l'actualise aussitôt.
- Aucun test sur de vrais téléphones ni avec un lecteur d'écran ; aucune mesure de terrain.
