# ESP Market v2 : avancement

Départ : commit `7ea93ce`. Branche `claude/v2-excellence`. Dernière mise à jour : 27 décembre 2026.
Statuts : à faire, en cours, implémentée, testée, bloquée, reportée. « Testée » veut dire : un test ou une mesure l'a montré, cité dans `esp-market-v2-audit.md`.

| Lot | Contenu | Statut |
|---|---|---|
| 0 | Inventaire, mesures de départ, reproduction du débordement des filtres | testée |
| A | Cibles tactiles, grilles qui ne débordent plus, fenêtre commune (`Modal`), mouvement réduit | testée |
| B | En-tête (Vendre, Catalogue, recherche, rangée des rayons), pied de page en quatre colonnes | testée |
| C | Filtres, tri, prix, motif de signalement, moyens de paiement, département et classe | testée |
| D | Accueil plus court avec pause, recherche, photo de secours, conseils par rayon | testée |
| E | Commande sans doublon, total minimum, prix final accepté par le client, lieu de remise vérifié | testée en local, migration `0024` à appliquer en production |
| F | Retour après connexion, pages privées, ouverture de boutique en six réponses | testée (compte d'essai) ; connexion Google réelle bloquée, voir plus bas |
| G | Droits de la base, en-têtes de sécurité, texte « Tes données » aligné sur le code | testée ; validation juridique bloquée |
| H | Vitesse, axe, clavier, titres et adresses de référence | testée en laboratoire |
| I | Améliorations à faible risque | reportée, voir l'audit |

## Journal des décisions

- **Pas de fausse « combobox » pour la recherche.** Les propositions sont des liens et des boutons : on les annonce comme tels, avec flèches, Échap et Entrée.
- **« Vendre » est orange dans l'en-tête.** Pendant les fêtes, le thème de Noël le passe en jaune, comme tous les boutons du bandeau rouge. Il redevient orange seul, à la fin du thème.
- **Le logo n'est pas recoloré.** axe signale « market » (2,84 à 4,09 pour 1). Un logotype est exempté (WCAG 1.4.3) : l'exception est écrite dans le test.
- **Un prix « Dès » n'engage personne.** Le vendeur accepte au prix de départ, ou propose un prix final que le client accepte ou refuse. Refuser annule la commande et remet le stock.
- **Le site marche avant et après la migration.** Sans `0024`, la commande part comme avant ; le prix final et la protection contre le doublon arrivent avec elle.
- **Ouverture de boutique en six réponses.** Logo, couverture, couleur, phrase et livraison se règlent ensuite. Le moyen de paiement reste demandé, choix fait sur `main`.
- **Une faute de frappe n'est corrigée que si le mot exact ne donne rien.** C'est ce qui sépare « crêpe » de « crème ».

## Bloqué

- **Production** : base Supabase et projet Vercel non accessibles depuis cette session. Rien n'y a été lu ni modifié.
- **Connexion Google réelle, notifications, mails, WhatsApp** : pas de clés ici. Testé avec des comptes d'essai.
- **Firefox, Safari, vrais téléphones** : seul Chromium est installé.
- **Questions juridiques** : à faire valider, liste dans l'audit.
