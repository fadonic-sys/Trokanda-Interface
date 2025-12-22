# TROKANDA - Checklist de Migration

## PRÉ-MIGRATION

### Comptes à créer (pendant que je prépare les fichiers)

- [ ] **Supabase** : https://supabase.com (base de données + stockage)
- [ ] **Railway** : https://railway.app (backend) OU **Render** : https://render.com
- [ ] **Vercel** : https://vercel.com (frontend)

### Informations à collecter

- [ ] DATABASE_URL Supabase (Settings > Database > URI)
- [ ] SUPABASE_URL (Settings > API > Project URL)
- [ ] SUPABASE_ANON_KEY (Settings > API > anon public)
- [ ] SUPABASE_SERVICE_KEY (Settings > API > service_role)

---

## PHASE 1 : SUPABASE (30 min)

### Création du projet

- [ ] Créer projet "trokanda-prod" dans Supabase
- [ ] Région : eu-central-1 (Francfort)
- [ ] Sauvegarder le mot de passe de la base

### Configuration base de données

- [ ] Copier DATABASE_URL depuis Settings > Database
- [ ] Exécuter `migration/schema.sql` dans SQL Editor
- [ ] Vérifier que toutes les tables sont créées (17 tables)

### Configuration Storage

- [ ] Créer bucket "public-assets" (public)
- [ ] Créer bucket "private-documents" (privé)
- [ ] (Optionnel) Exécuter `migration/supabase-storage-setup.sql`

---

## PHASE 2 : BACKEND - Railway (2h)

### Déploiement

- [ ] Connecter Railway au repo GitHub
- [ ] Configurer root directory : `/`
- [ ] Build command : `npm install && npm run build`
- [ ] Start command : `npm run start`

### Variables d'environnement

Copier depuis `migration/env-template.txt` et remplir :

- [ ] NODE_ENV=production
- [ ] PORT=5000
- [ ] DATABASE_URL (Supabase)
- [ ] SESSION_SECRET (générer nouveau)
- [ ] ENCRYPTION_KEY
- [ ] STRIPE_SECRET_KEY
- [ ] SUPABASE_URL
- [ ] SUPABASE_SERVICE_KEY

### Stripe Webhook

- [ ] Attendre que le backend soit déployé
- [ ] Copier l'URL Railway (ex: trokanda-xxx.railway.app)
- [ ] Créer webhook dans Stripe Dashboard : `https://[url]/api/stripe/webhook`
- [ ] Copier STRIPE_WEBHOOK_SECRET (whsec_xxx)
- [ ] Ajouter dans Railway variables

### Vérification backend

- [ ] `curl https://[url]/api/listings` retourne 200
- [ ] `curl https://[url]/api/auth/user` retourne 401 (normal, non connecté)

---

## PHASE 3 : FRONTEND - Vercel (1h)

### Déploiement

- [ ] Connecter Vercel au repo GitHub
- [ ] Root directory : `client`
- [ ] Framework : Vite
- [ ] Build command : `npm run build`
- [ ] Output directory : `dist`

### Variables d'environnement

- [ ] VITE_API_URL=https://[votre-url-railway]
- [ ] VITE_STRIPE_PUBLIC_KEY=pk_live_xxx

### Vérification frontend

- [ ] Page d'accueil charge
- [ ] Logo et styles corrects
- [ ] Pas d'erreurs console

---

## PHASE 4 : DNS (si domaine personnalisé)

### Backend (api.trokanda.com)

- [ ] Ajouter domaine dans Railway > Settings > Domains
- [ ] Configurer CNAME : api → [url-railway]

### Frontend (trokanda.com)

- [ ] Ajouter domaine dans Vercel > Settings > Domains
- [ ] Configurer A record ou CNAME selon instructions Vercel

### Mise à jour variables

- [ ] Mettre à jour VITE_API_URL avec le domaine final
- [ ] Mettre à jour webhook Stripe avec le domaine final

---

## PHASE 5 : VALIDATION FINALE (1h)

### Tests fonctionnels

- [ ] Inscription/Connexion utilisateur
- [ ] Affichage liste des offres
- [ ] Création d'une offre test
- [ ] Upload d'image sur l'offre
- [ ] Recherche et filtres
- [ ] Messagerie (si autre utilisateur disponible)
- [ ] Page admin accessible (si admin)

### Tests Stripe (mode test si possible)

- [ ] Page checkout accessible
- [ ] Paiement test fonctionne
- [ ] Webhook reçu (vérifier logs Railway)

### Test de synchronisation

```bash
./scripts/test-sync.sh https://api.trokanda.com
```

- [ ] Tous les tests passent

---

## POST-MIGRATION

### Monitoring

- [ ] Configurer alertes Railway (optionnel)
- [ ] Vérifier logs Supabase Database > Logs
- [ ] Monitorer 24-48h

### Nettoyage

- [ ] Arrêter le workflow Replit (ne pas supprimer immédiatement)
- [ ] Garder Replit 1 semaine comme backup
- [ ] Supprimer après validation complète

### Backup

- [ ] Activer Point-in-Time Recovery dans Supabase (plan payant)
- [ ] OU configurer backup manuel hebdomadaire

---

## EN CAS DE PROBLÈME

### Backend ne démarre pas

```bash
# Vérifier les logs Railway
# Variables manquantes ?
```

### Base de données inaccessible

```bash
# Vérifier DATABASE_URL
# Port correct (6543 pour pooler) ?
# SSL activé ?
```

### Images ne chargent pas

```bash
# Bucket public configuré ?
# SUPABASE_URL correct ?
```

### Stripe webhook échoue

```bash
# STRIPE_WEBHOOK_SECRET correct ?
# URL webhook dans Stripe Dashboard correcte ?
```

---

## RÉSUMÉ TEMPS

| Phase | Durée | Status |
|-------|-------|--------|
| Création comptes | 15 min | ☐ |
| Supabase setup | 30 min | ☐ |
| Backend Railway | 2h | ☐ |
| Frontend Vercel | 1h | ☐ |
| DNS + Stripe | 30 min | ☐ |
| Validation | 1h | ☐ |
| **TOTAL** | **~5-6h** | |
