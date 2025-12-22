/**
 * TROKANDA - Supabase Storage Integration
 * 
 * Ce module remplace Replit Object Storage par Supabase Storage.
 * Utilise la même interface pour faciliter la migration.
 * 
 * CONFIGURATION REQUISE:
 * - SUPABASE_URL: URL du projet Supabase
 * - SUPABASE_SERVICE_KEY: Clé service (bypass RLS)
 * 
 * INSTALLATION REQUISE (uniquement après migration):
 * npm install @supabase/supabase-js
 */

// NOTE: Ce module ne sera actif qu'après l'installation de @supabase/supabase-js
// Pour l'instant, il sert de référence pour la migration
// Décommentez l'import ci-dessous après: npm install @supabase/supabase-js
// import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Types locaux temporaires (à supprimer après installation de @supabase/supabase-js)
type SupabaseClient = {
  storage: {
    from: (bucket: string) => {
      upload: (path: string, file: Buffer, options: any) => Promise<{ data: any; error: any }>;
      download: (path: string) => Promise<{ data: any; error: any }>;
      remove: (paths: string[]) => Promise<{ error: any }>;
      list: (folder: string) => Promise<{ data: any[]; error: any }>;
      getPublicUrl: (path: string) => { data: { publicUrl: string } };
      createSignedUrl: (path: string, expiresIn: number) => Promise<{ data: { signedUrl: string }; error: any }>;
    };
  };
};

// Fonction createClient simulée (à remplacer par l'import réel)
function createClient(url: string, key: string, options?: any): SupabaseClient {
  throw new Error('Supabase client not installed. Run: npm install @supabase/supabase-js');
}

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;

// Buckets configurés
const PUBLIC_BUCKET = 'public-assets';
const PRIVATE_BUCKET = 'private-documents';

let supabaseClient: SupabaseClient | null = null;

function getSupabaseClient(): SupabaseClient {
  if (!supabaseClient) {
    if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
      throw new Error('SUPABASE_URL and SUPABASE_SERVICE_KEY must be set');
    }
    supabaseClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });
  }
  return supabaseClient;
}

export interface UploadResult {
  success: boolean;
  url?: string;
  path?: string;
  error?: string;
}

/**
 * Upload un fichier vers Supabase Storage
 */
export async function uploadFile(
  bucket: 'public' | 'private',
  filePath: string,
  fileBuffer: Buffer,
  contentType: string
): Promise<UploadResult> {
  try {
    const client = getSupabaseClient();
    const bucketName = bucket === 'public' ? PUBLIC_BUCKET : PRIVATE_BUCKET;
    
    const { data, error } = await client.storage
      .from(bucketName)
      .upload(filePath, fileBuffer, {
        contentType,
        upsert: true // Remplace si existe
      });

    if (error) {
      console.error('Supabase upload error:', error);
      return { success: false, error: error.message };
    }

    // Générer l'URL publique ou signée
    let url: string;
    if (bucket === 'public') {
      const { data: urlData } = client.storage
        .from(bucketName)
        .getPublicUrl(filePath);
      url = urlData.publicUrl;
    } else {
      // URL signée valide 1 heure
      const { data: signedData, error: signedError } = await client.storage
        .from(bucketName)
        .createSignedUrl(filePath, 3600);
      
      if (signedError) {
        return { success: false, error: signedError.message };
      }
      url = signedData.signedUrl;
    }

    return {
      success: true,
      url,
      path: data.path
    };
  } catch (error: any) {
    console.error('Upload error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Upload une image de listing (public)
 */
export async function uploadListingImage(
  listingId: string,
  fileBuffer: Buffer,
  filename: string,
  contentType: string
): Promise<UploadResult> {
  const extension = filename.split('.').pop() || 'jpg';
  const uniqueName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${extension}`;
  const filePath = `listings/${listingId}/${uniqueName}`;
  
  return uploadFile('public', filePath, fileBuffer, contentType);
}

/**
 * Upload un document de vérification (privé)
 */
export async function uploadDocument(
  userId: string,
  listingId: string,
  fileBuffer: Buffer,
  filename: string,
  contentType: string
): Promise<UploadResult> {
  const extension = filename.split('.').pop() || 'pdf';
  const uniqueName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${extension}`;
  const filePath = `documents/${userId}/${listingId}/${uniqueName}`;
  
  return uploadFile('private', filePath, fileBuffer, contentType);
}

/**
 * Récupérer un fichier depuis Supabase Storage
 */
export async function downloadFile(
  bucket: 'public' | 'private',
  filePath: string
): Promise<{ data: Buffer | null; error: string | null }> {
  try {
    const client = getSupabaseClient();
    const bucketName = bucket === 'public' ? PUBLIC_BUCKET : PRIVATE_BUCKET;
    
    const { data, error } = await client.storage
      .from(bucketName)
      .download(filePath);

    if (error) {
      return { data: null, error: error.message };
    }

    const buffer = Buffer.from(await data.arrayBuffer());
    return { data: buffer, error: null };
  } catch (error: any) {
    return { data: null, error: error.message };
  }
}

/**
 * Supprimer un fichier
 */
export async function deleteFile(
  bucket: 'public' | 'private',
  filePath: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const client = getSupabaseClient();
    const bucketName = bucket === 'public' ? PUBLIC_BUCKET : PRIVATE_BUCKET;
    
    const { error } = await client.storage
      .from(bucketName)
      .remove([filePath]);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Générer une URL signée pour un document privé
 */
export async function getSignedUrl(
  filePath: string,
  expiresIn: number = 3600 // 1 heure par défaut
): Promise<{ url: string | null; error: string | null }> {
  try {
    const client = getSupabaseClient();
    
    const { data, error } = await client.storage
      .from(PRIVATE_BUCKET)
      .createSignedUrl(filePath, expiresIn);

    if (error) {
      return { url: null, error: error.message };
    }

    return { url: data.signedUrl, error: null };
  } catch (error: any) {
    return { url: null, error: error.message };
  }
}

/**
 * Lister les fichiers d'un répertoire
 */
export async function listFiles(
  bucket: 'public' | 'private',
  folder: string
): Promise<{ files: string[]; error: string | null }> {
  try {
    const client = getSupabaseClient();
    const bucketName = bucket === 'public' ? PUBLIC_BUCKET : PRIVATE_BUCKET;
    
    const { data, error } = await client.storage
      .from(bucketName)
      .list(folder);

    if (error) {
      return { files: [], error: error.message };
    }

    return { 
      files: data.map((file: { name: string }) => `${folder}/${file.name}`), 
      error: null 
    };
  } catch (error: any) {
    return { files: [], error: error.message };
  }
}

/**
 * Vérifier si Supabase Storage est configuré
 */
export function isSupabaseStorageConfigured(): boolean {
  return !!(SUPABASE_URL && SUPABASE_SERVICE_KEY);
}

/**
 * Migrer un fichier depuis une URL externe vers Supabase
 * Utile pour migrer les fichiers existants de Replit Object Storage
 */
export async function migrateFileFromUrl(
  sourceUrl: string,
  bucket: 'public' | 'private',
  targetPath: string
): Promise<UploadResult> {
  try {
    const response = await fetch(sourceUrl);
    if (!response.ok) {
      return { success: false, error: `Failed to fetch: ${response.statusText}` };
    }
    
    const buffer = Buffer.from(await response.arrayBuffer());
    const contentType = response.headers.get('content-type') || 'application/octet-stream';
    
    return uploadFile(bucket, targetPath, buffer, contentType);
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
