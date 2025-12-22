# Migration TROKANDA - Guide Pas à Pas

## Recommandation : SUPABASE

### Pourquoi Supabase plutôt que Neon ?

| Critère | Supabase | Neon |
|---------|----------|------|
| **PostgreSQL géré** | Oui | Oui |
| **Stockage fichiers intégré** | Oui (remplace Object Storage) | Non |
| **Cold start** | Aucun (always-on) | Oui (latence au démarrage) |
| **Extensions** | pgcrypto, uuid-ossp, pg_trgm inclus | Oui |
| **Dashboard SQL** | Excellent | Bon |
| **Tier gratuit** | 500 MB BDD + 1 GB stockage | 0.5 GB BDD |
| **Prix production** | ~25€/mois | ~19€/mois + stockage séparé |
| **Auth intégré** | Oui (optionnel) | Non |
| **CDN pour assets** | Oui | Non |

**Verdict** : Supabase offre une solution tout-en-un idéale pour TROKANDA car il remplace à la fois la base PostgreSQL ET le stockage de fichiers de Replit.

---

## Temps Estimé Total : 6-7 heures

| Phase | Durée | Description |
|-------|-------|-------------|
| 1. Préparation | 30 min | Export secrets, inventaire |
| 2. Supabase | 30 min | Création projet, configuration |
| 3. Import BDD | 1h | Schéma + données |
| 4. Fichiers | 1h | Migration images/documents |
| 5. Backend | 2h | Railway/Render + Stripe |
| 6. Frontend | 1h | Vercel + configuration |
| 7. Validation | 1h | Tests + DNS |

---

## PHASE 1 : Préparation (30 min)

### 1.1 Inventaire des secrets à migrer

Copiez ces valeurs depuis Replit (Settings > Secrets) :

```
SESSION_SECRET=<copier la valeur>
ENCRYPTION_KEY=36350469c562edb7bb655f8cc86c24edc4ba57201a1aa0b6dec829fc027abe21
```

### 1.2 Secrets Stripe (depuis dashboard.stripe.com)

```
STRIPE_SECRET_KEY=sk_live_xxx (ou sk_test_xxx pour dev)
STRIPE_WEBHOOK_SECRET=<à recréer après déploiement backend>
VITE_STRIPE_PUBLIC_KEY=pk_live_xxx (ou pk_test_xxx)
```

### 1.3 OpenAI (optionnel)

```
AI_INTEGRATIONS_OPENAI_API_KEY=<votre clé>
AI_INTEGRATIONS_OPENAI_BASE_URL=https://api.openai.com/v1
```

---

## PHASE 2 : Création Supabase (30 min)

### 2.1 Créer le projet

1. Aller sur https://supabase.com
2. Créer un compte (GitHub login recommandé)
3. Cliquer "New Project"
4. Configuration :
   - **Name** : `trokanda-prod`
   - **Database Password** : Générer un mot de passe fort (SAUVEGARDEZ-LE)
   - **Region** : `eu-central-1` (Francfort) ou `eu-west-1` (Ireland)
   - **Pricing Plan** : Free (pour commencer)

5. Attendre 2-3 minutes pour la création

### 2.2 Récupérer la DATABASE_URL

1. Aller dans **Settings > Database**
2. Section "Connection string" > Onglet "URI"
3. Copier la chaîne (remplacer `[YOUR-PASSWORD]` par le mot de passe créé)

Format :
```
postgresql://postgres.[ref]:[password]@aws-0-eu-central-1.pooler.supabase.com:6543/postgres
```

**IMPORTANT** : Utilisez le port `6543` (transaction pooler) pour les applications Node.js.

### 2.3 Activer les extensions nécessaires

Dans Supabase > **SQL Editor**, exécuter :

```sql
-- Extensions utilisées par TROKANDA
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
```

---

## PHASE 3 : Import Base de Données (1h)

### 3.1 Appliquer le schéma Drizzle

Option A - Via Drizzle Kit (recommandé) :
```bash
# Dans le terminal local avec la nouvelle DATABASE_URL
export DATABASE_URL="postgresql://postgres.[ref]:[password]@aws-0-eu-central-1.pooler.supabase.com:6543/postgres"
npm run db:push
```

Option B - Via SQL Editor Supabase :
Copiez le contenu du fichier `migration/schema.sql` (fourni ci-dessous) dans l'éditeur SQL Supabase.

### 3.2 Vérifier les tables créées

Dans Supabase > **Table Editor**, vous devez voir :
- sessions
- users
- listings
- transactions
- disputes
- dispute_messages
- messages
- favorites
- admin_audit_log
- listing_documents
- reviews
- review_reports
- notifications
- user_activities
- ai_recommendations
- kyc_documents
- transaction_status_history

### 3.3 Importer les données existantes

**Note** : Si la BDD Replit est inaccessible, vous repartirez à zéro. Sinon :

```bash
# Export depuis Replit (si accessible)
pg_dump $DATABASE_URL --no-owner --no-acl --data-only > data_backup.sql

# Import vers Supabase
psql $NEW_DATABASE_URL < data_backup.sql
```

---

## PHASE 4 : Migration Stockage Fichiers (1h)

### 4.1 Créer un bucket Supabase Storage

1. Aller dans **Storage** > Create bucket
2. Créer deux buckets :
   - `public-assets` (cocher "Public bucket")
   - `private-documents` (laisser privé)

### 4.2 Configurer les politiques d'accès

Pour `public-assets`, ajouter une politique :
```sql
-- Lecture publique
CREATE POLICY "Public Access" ON storage.objects
FOR SELECT USING (bucket_id = 'public-assets');

-- Upload authentifié (si nécessaire)
CREATE POLICY "Authenticated Upload" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'public-assets');
```

### 4.3 Mettre à jour le code backend

Voir le fichier `server/supabaseStorage.ts` fourni pour l'intégration.

---

## PHASE 5 : Déploiement Backend (2h)

### 5.1 Choisir Railway ou Render

| Critère | Railway | Render |
|---------|---------|--------|
| Free tier | 5$/mois crédit | 750h/mois gratuites |
| Déploiement | GitHub direct | GitHub direct |
| Logs | Excellents | Bons |
| Variables env | Interface simple | Interface simple |
| SSL | Automatique | Automatique |

**Recommandation** : Railway pour sa simplicité.

### 5.2 Déploiement Railway

1. Aller sur https://railway.app
2. "Start a New Project" > "Deploy from GitHub repo"
3. Autoriser l'accès au repo TROKANDA
4. Configuration :
   - **Root Directory** : `/` (racine)
   - **Build Command** : `npm install && npm run build`
   - **Start Command** : `npm run start`

### 5.3 Variables d'environnement Railway

Ajouter dans **Variables** :

```env
NODE_ENV=production
PORT=5000
DATABASE_URL=postgresql://postgres.[ref]:[password]@aws-0-eu-central-1.pooler.supabase.com:6543/postgres
SESSION_SECRET=<votre secret>
ENCRYPTION_KEY=36350469c562edb7bb655f8cc86c24edc4ba57201a1aa0b6dec829fc027abe21
STRIPE_SECRET_KEY=sk_live_xxx
VITE_STRIPE_PUBLIC_KEY=pk_live_xxx
AI_INTEGRATIONS_OPENAI_API_KEY=<si utilisé>
AI_INTEGRATIONS_OPENAI_BASE_URL=https://api.openai.com/v1
SUPABASE_URL=https://[ref].supabase.co
SUPABASE_SERVICE_KEY=<clé service Supabase>
```

### 5.4 Reconfigurer Stripe Webhook

1. Aller dans https://dashboard.stripe.com/webhooks
2. Supprimer l'ancien webhook Replit
3. Créer un nouveau webhook :
   - **URL** : `https://votre-app.railway.app/api/stripe/webhook`
   - **Events** : Sélectionner tous les événements
4. Copier le **Signing secret** (`whsec_xxx`)
5. Ajouter dans Railway :
   ```env
   STRIPE_WEBHOOK_SECRET=whsec_xxx
   ```

### 5.5 Domaine personnalisé (optionnel)

Dans Railway > Settings > Domains :
1. Ajouter `api.trokanda.com`
2. Configurer le DNS : CNAME vers l'URL Railway

---

## PHASE 6 : Déploiement Frontend (1h)

### 6.1 Déploiement Vercel

1. Aller sur https://vercel.com
2. "Add New" > "Project"
3. Importer depuis GitHub
4. Configuration :
   - **Framework Preset** : Vite
   - **Root Directory** : `client`
   - **Build Command** : `npm run build`
   - **Output Directory** : `dist`

### 6.2 Variables d'environnement Vercel

```env
VITE_API_URL=https://api.trokanda.com
VITE_STRIPE_PUBLIC_KEY=pk_live_xxx
```

### 6.3 Domaine personnalisé

1. Dans Vercel > Settings > Domains
2. Ajouter `trokanda.com` et `www.trokanda.com`
3. Configurer DNS :
   - A record : vers IP Vercel
   - CNAME www : vers cname.vercel-dns.com

---

## PHASE 7 : Validation Finale (1h)

### 7.1 Checklist de tests

```
☐ Page d'accueil charge correctement
☐ Connexion utilisateur fonctionne
☐ Liste des offres s'affiche
☐ Création d'une offre test
☐ Upload d'image fonctionne
☐ Recherche et filtres fonctionnent
☐ Page de checkout accessible
☐ Webhook Stripe reçu (vérifier logs Railway)
☐ Messagerie entre utilisateurs
☐ Panel admin accessible
```

### 7.2 Test de synchronisation

```bash
chmod +x scripts/test-sync.sh
./scripts/test-sync.sh https://api.trokanda.com
```

### 7.3 Monitoring

- **Railway** : Logs en temps réel dans le dashboard
- **Supabase** : Database > Logs pour les requêtes lentes
- **Vercel** : Analytics intégrées

---

## En cas de problème

### Base de données inaccessible
```bash
# Vérifier la connexion
psql $DATABASE_URL -c "SELECT 1"
```

### Erreur Stripe webhook
1. Vérifier le STRIPE_WEBHOOK_SECRET
2. Vérifier l'URL dans le dashboard Stripe
3. Consulter les logs Railway

### Images ne s'affichent pas
1. Vérifier le bucket Supabase est public
2. Vérifier les URLs dans la base de données

---

## Contacts utiles

- **Supabase Support** : https://supabase.com/dashboard/support
- **Railway Discord** : https://discord.gg/railway
- **Stripe Support** : https://support.stripe.com

---

## Après la migration

1. **Désactiver Replit** : Arrêter le workflow, ne pas supprimer immédiatement
2. **Surveiller** : 24-48h de monitoring intensif
3. **Backup** : Configurer les sauvegardes automatiques Supabase
4. **DNS TTL** : Réduire à 300s avant migration, remonter après stabilisation
