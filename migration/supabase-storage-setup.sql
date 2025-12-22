-- TROKANDA - Configuration Supabase Storage
-- Execute dans Supabase SQL Editor APRÈS avoir créé les buckets via l'interface

-- ============================================
-- BUCKET: public-assets (images des listings)
-- ============================================

-- Politique: Lecture publique pour tous
CREATE POLICY "Public Read Access for Assets" 
ON storage.objects FOR SELECT 
USING (bucket_id = 'public-assets');

-- Politique: Upload par utilisateurs authentifiés
CREATE POLICY "Authenticated Upload for Assets" 
ON storage.objects FOR INSERT 
WITH CHECK (
  bucket_id = 'public-assets' 
  AND auth.role() = 'authenticated'
);

-- Politique: Suppression par le propriétaire
CREATE POLICY "Owner Delete for Assets" 
ON storage.objects FOR DELETE 
USING (
  bucket_id = 'public-assets' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- ============================================
-- BUCKET: private-documents (documents de vérification)
-- ============================================

-- Politique: Lecture par le propriétaire uniquement
CREATE POLICY "Owner Read for Documents" 
ON storage.objects FOR SELECT 
USING (
  bucket_id = 'private-documents' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Politique: Upload par utilisateurs authentifiés
CREATE POLICY "Authenticated Upload for Documents" 
ON storage.objects FOR INSERT 
WITH CHECK (
  bucket_id = 'private-documents' 
  AND auth.role() = 'authenticated'
);

-- Politique: Lecture par les admins
CREATE POLICY "Admin Read for Documents" 
ON storage.objects FOR SELECT 
USING (
  bucket_id = 'private-documents' 
  AND EXISTS (
    SELECT 1 FROM public.users 
    WHERE id = auth.uid()::text 
    AND (is_admin = true OR role IN ('moderator', 'super_admin'))
  )
);

-- ============================================
-- NOTES IMPORTANTES
-- ============================================
-- 
-- Pour utiliser ces politiques avec le backend Node.js (sans auth Supabase):
-- Utilisez la clé SERVICE_ROLE qui bypass les politiques RLS
--
-- Alternative: Désactiver RLS sur storage.objects si vous gérez
-- les permissions côté backend:
--
-- ALTER TABLE storage.objects DISABLE ROW LEVEL SECURITY;
--
-- Cette approche est recommandée pour TROKANDA car l'auth est gérée
-- par le backend (session express) et non par Supabase Auth.
