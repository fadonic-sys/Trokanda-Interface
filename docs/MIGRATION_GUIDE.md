# Guide de Migration TROKANDA

## Objectif
Migrer TROKANDA depuis Replit vers une infrastructure externe plus stable et contrôlable.

## Architecture Cible

```
┌─────────────────────────────────────────────────────────────┐
│                    ENVIRONNEMENT PRODUCTION                 │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│   [Frontend]  ──HTTP──▶  [Backend API]  ──SQL──▶  [BDD]    │
│      │                        │                     │       │
│   Vercel/                  Railway/               Neon/     │
│   Netlify                  Render                Supabase   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## Variables d'Environnement Requises

### Base de données
```env
DATABASE_URL=postgresql://user:password@host:5432/database_name?sslmode=require
```

### Stripe (Paiements)
```env
STRIPE_SECRET_KEY=sk_live_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
VITE_STRIPE_PUBLIC_KEY=pk_live_xxx
```

### Authentification
```env
SESSION_SECRET=<random-32-chars>
REPLIT_DOMAINS=votredomaine.com
```

### Object Storage (Images/Documents)
```env
# Pour Replit Object Storage (si conservé)
DEFAULT_OBJECT_STORAGE_BUCKET_ID=<bucket-id>
PUBLIC_OBJECT_SEARCH_PATHS=public
PRIVATE_OBJECT_DIR=.private

# Alternative: AWS S3, Cloudflare R2, etc.
# AWS_ACCESS_KEY_ID=xxx
# AWS_SECRET_ACCESS_KEY=xxx
# AWS_BUCKET_NAME=trokanda-assets
# AWS_REGION=eu-west-1
```

### OpenAI (optionnel)
```env
AI_INTEGRATIONS_OPENAI_API_KEY=sk-xxx
AI_INTEGRATIONS_OPENAI_BASE_URL=https://api.openai.com/v1
```

### Configuration Application
```env
NODE_ENV=production
PORT=5000
ENCRYPTION_KEY=<random-64-hex-chars>
```

## Étapes de Migration

### 1. Préparer la Base de Données (Neon/Supabase)

#### Option A: Neon
1. Créer un compte sur https://neon.tech
2. Créer un nouveau projet "trokanda-prod"
3. Copier la DATABASE_URL (format: `postgresql://...@ep-xxx.eu-central-1.aws.neon.tech/neondb?sslmode=require`)

#### Option B: Supabase
1. Créer un compte sur https://supabase.com
2. Créer un nouveau projet
3. Aller dans Settings > Database > Connection String
4. Copier la connection string (mode "URI")

### 2. Migrer les Données

```bash
# Exporter depuis Replit (quand la BDD est accessible)
pg_dump $DATABASE_URL --no-owner --no-acl > backup.sql

# Importer vers Neon/Supabase
psql $NEW_DATABASE_URL < backup.sql
```

### 3. Déployer le Backend (Railway/Render)

#### Option A: Railway
1. Créer un compte sur https://railway.app
2. New Project > Deploy from GitHub
3. Connecter le repo GitHub
4. Ajouter les variables d'environnement
5. Déployer

#### Option B: Render
1. Créer un compte sur https://render.com
2. New > Web Service
3. Connecter le repo GitHub
4. Build Command: `npm install && npm run build`
5. Start Command: `npm run start`
6. Ajouter les variables d'environnement

### 4. Déployer le Frontend (Vercel/Netlify)

#### Option A: Vercel
```bash
# Dans le dossier client
npm install -g vercel
vercel --prod
```

Configuration:
- Build Command: `npm run build`
- Output Directory: `dist`
- Framework Preset: Vite

#### Option B: Netlify
1. Créer un compte sur https://netlify.com
2. New site from Git
3. Build command: `cd client && npm run build`
4. Publish directory: `client/dist`

### 5. Configurer Stripe

1. Aller dans Dashboard Stripe > Developers > Webhooks
2. Supprimer l'ancien webhook Replit
3. Créer un nouveau webhook pointant vers: `https://api.votredomaine.com/api/stripe/webhook`
4. Sélectionner tous les événements nécessaires
5. Copier le Webhook Signing Secret

### 6. Configurer le DNS

| Sous-domaine | Service | Type |
|--------------|---------|------|
| api.votredomaine.com | Railway/Render | CNAME |
| votredomaine.com | Vercel/Netlify | CNAME/A |

## Checklist de Validation

```
☐ Base de données connectée (test: SELECT 1)
☐ API accessible (test: GET /api/listings)
☐ Authentification fonctionnelle
☐ Upload d'images fonctionnel
☐ Stripe paiements test OK
☐ Stripe webhooks reçus
☐ Frontend charge correctement
☐ Test de synchronisation complet passé
```

## Script de Test Post-Migration

```bash
chmod +x scripts/test-sync.sh
./scripts/test-sync.sh https://api.votredomaine.com
```

## Rollback

En cas de problème:
1. Pointer le DNS vers Replit
2. Restaurer les variables d'environnement originales
3. Redéployer sur Replit

## Support

Pour toute question, contacter l'équipe technique.
