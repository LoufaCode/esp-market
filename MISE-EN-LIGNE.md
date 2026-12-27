# Mettre la vraie version en ligne

À faire une seule fois, par Loufa. Tant que ce n'est pas fini, le site actuel ne bouge pas.

## 1. La base (Supabase)

1. Sur [supabase.com](https://supabase.com), crée un **nouveau** projet `esp-market` (gratuit). Ne réutilise pas celui de The Crusher.
2. Menu **SQL Editor** : colle tout `supabase/migrations/0001_base.sql`, clique **Run**. Puis pareil avec `0002_fonctions.sql`, `0003_logo_et_regles.sql`, `0004_rayons.sql`, `0005_apporter_avis_chiffres.sql`, et ainsi de suite, dans l'ordre des numéros, jusqu'au dernier fichier du dossier (`0024_commandes_sures.sql` aujourd'hui).
3. Menu **Project Settings > API Keys** : repère l'**URL du projet** et la clé **publishable**. Ces deux-là sont publiques. La clé **secret** ne sert pas : ne la copie nulle part.

## 2. La connexion Google

1. Dans Supabase, **Authentication > Sign In / Providers > Google** : copie l'adresse « Callback URL ».
2. Sur [console.cloud.google.com](https://console.cloud.google.com), crée un projet `esp-market`, remplis l'écran de consentement (type **Externe**), puis crée un **ID client OAuth** de type **Application Web**. Dans « URI de redirection autorisés », colle l'adresse copiée.
3. Colle l'ID client et le secret dans Supabase, active Google, enregistre.
4. Dans Google, clique **Publier l'application**. Sinon seuls les comptes de test peuvent se connecter.
5. Dans Supabase, **Authentication > URL Configuration** : mets l'adresse du site dans **Site URL**, et ajoute dans **Redirect URLs** l'adresse du site suivie de `/**`, et `http://localhost:3100/**`.

## 3. Relier le site (Vercel)

Projet `esp-market` > **Settings > Environment Variables**, environnement **Production** :

- `NEXT_PUBLIC_SUPABASE_URL` : l'URL du projet
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` : la clé publishable

Pour les notifications sur téléphone (gratuites), deux de plus. La commande `npx web-push generate-vapid-keys` les fabrique :

- `NEXT_PUBLIC_VAPID_PUBLIC_KEY` : la clé publique
- `VAPID_PRIVATE_KEY` : la clé privée. Ne la montre à personne, et ne la change plus : sinon chacun doit réactiver ses notifications.

Sans elles, la messagerie marche, mais le bouton « Me prévenir » ne s'affiche pas.

Pour essayer d'abord sur ton PC, mets les deux mêmes lignes dans un fichier `.env.local` (il n'est jamais envoyé sur GitHub).

## 4. Devenir administrateur

Connecte-toi une première fois sur le site. Puis, dans le SQL Editor, avec ton adresse Google :

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'TON-ADRESSE');
```

La page `/admin` s'ouvre alors pour toi.

## 5. Avant de publier

- Le catalogue part **vide** : les boutiques d'essai n'existent que sur ton PC. Fais ouvrir 5 à 10 vraies boutiques et valide-les avant d'annoncer le site.
- Passe toi-même une commande complète sur ton téléphone.
- Supabase met en pause un projet gratuit qui ne sert pas pendant une semaine.

## Travailler sans rien de tout ça

`npm run dev -- -p 3100` : sans clés, le site utilise une base d'essai sur ton PC, avec des comptes d'essai sur `/connexion`. Elle est effacée à chaque arrêt. `npm test` vérifie les règles de la base.

## Mettre à jour un site déjà en ligne : la migration 0024

1. Fais une sauvegarde de la base (celle de `0022` et `0023`, ou un export Supabase).
2. Vérifie que `0001` à `0023` sont déjà appliquées. S'il en manque, applique-les d'abord, dans l'ordre.
3. Colle `supabase/migrations/0024_commandes_sures.sql` dans le **SQL Editor**, une seule fois. Elle ajoute des colonnes et remplace des fonctions, sans effacer de commande.
4. Fais une commande d'essai entre deux comptes de l'équipe : un produit « à partir de », un prix final proposé, puis accepté.

Le site marche dans les deux ordres : code d'abord ou migration d'abord.

**Revenir en arrière.** Le code : dans Vercel, **Deployments**, l'ancienne version, **Promote to Production**. La base : colle `supabase/retour/0024_retour.sql`. Les commandes et les colonnes restent. Avant, termine les commandes où un prix final attend une réponse.
