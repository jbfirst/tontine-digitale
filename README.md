# Tontine Digitale

Suivi de tontine (cotisation tournante) : membres, ordre de passage, tours,
et paiements — pour remplacer le cahier et les groupes WhatsApp.

## Stack

- React + TypeScript + Vite
- Tailwind CSS v4
- Supabase (PostgreSQL managé + authentification email/mot de passe)
- Déploiement : Vercel

## Démarrage local

```bash
npm install
cp .env.example .env   # puis remplis avec tes clés Supabase (SANS guillemets)
npm run dev
```

## Base de données

1. Crée un projet sur [supabase.com](https://supabase.com) (gratuit).
2. Dans **SQL Editor**, colle et exécute le contenu de `supabase/schema.sql`.
3. Dans **Project Settings > API**, récupère `Project URL` et la clé
   `anon` / `publishable`, et mets-les dans ton `.env`.

Si tu avais déjà exécuté une version précédente du schéma, exécute aussi
`supabase/migration_v2.sql` (ajoute le lien de partage public + active le
temps réel — voir Fonctionnalités ci-dessous).

### Connexion Google (optionnel)

1. Google Cloud Console → Credentials → OAuth client ID → ajoute comme
   redirect URI : `https://TON-PROJET.supabase.co/auth/v1/callback`.
2. Supabase → Authentication → Providers → Google → colle Client ID/Secret.
3. Supabase → Authentication → URL Configuration → Redirect URLs → ajoute
   `http://localhost:5173/tableau-de-bord` et ton URL de prod équivalente.

## Déploiement (Vercel)

1. Importe le repo sur [vercel.com](https://vercel.com).
2. Ajoute les mêmes variables d'environnement que ton `.env`
   (Settings > Environment Variables), **sans guillemets**.
3. Déploie.

## Fonctionnalités

- Créer une tontine (montant, fréquence, membres, ordre de passage)
- Génération automatique des tours selon la fréquence
- Marquer les cotisations comme payées / en attente
- Vue circulaire des membres avec le bénéficiaire du tour en cours
- Historique complet des tours
- Connexion Google (en plus de l'email/mot de passe)
- Statistiques agrégées (total collecté, retards, membres)
- Rappel de cotisation en un clic via WhatsApp
- Lien public de consultation en lecture seule, sans compte
- Mises à jour en temps réel (Supabase Realtime)
- Export PDF du récapitulatif d'une tontine
- Mode sombre
