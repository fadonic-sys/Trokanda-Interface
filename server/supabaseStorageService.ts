import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'crypto';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;

class SupabaseStorageService {
  private client: SupabaseClient | null = null;
  private bucketName = 'uploads';

  private getClient(): SupabaseClient {
    if (!this.client) {
      if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
        throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_KEY environment variables');
      }
      this.client = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
    }
    return this.client;
  }

  async uploadImage(buffer: Buffer, mimeType: string): Promise<string> {
    const client = this.getClient();
    const fileId = randomUUID();
    
    const { data, error } = await client.storage
      .from(this.bucketName)
      .upload(fileId, buffer, {
        contentType: mimeType,
        upsert: false
      });

    if (error) {
      console.error('Supabase upload error:', error);
      throw new Error(`Failed to upload image: ${error.message}`);
    }

    const { data: urlData } = client.storage
      .from(this.bucketName)
      .getPublicUrl(fileId);

    return urlData.publicUrl;
  }

  async uploadDocument(buffer: Buffer, mimeType: string, folder: string = 'documents'): Promise<string> {
    const client = this.getClient();
    const fileId = `${folder}/${randomUUID()}`;
    
    const { data, error } = await client.storage
      .from(this.bucketName)
      .upload(fileId, buffer, {
        contentType: mimeType,
        upsert: false
      });

    if (error) {
      console.error('Supabase document upload error:', error);
      throw new Error(`Failed to upload document: ${error.message}`);
    }

    const { data: urlData } = client.storage
      .from(this.bucketName)
      .getPublicUrl(fileId);

    return urlData.publicUrl;
  }

  async deleteFile(fileUrl: string): Promise<boolean> {
    try {
      const client = this.getClient();
      const pathMatch = fileUrl.match(/\/uploads\/(.+)$/);
      if (!pathMatch) {
        console.warn('Could not extract file path from URL:', fileUrl);
        return false;
      }
      
      const filePath = pathMatch[1];
      const { error } = await client.storage
        .from(this.bucketName)
        .remove([filePath]);

      if (error) {
        console.error('Supabase delete error:', error);
        return false;
      }

      return true;
    } catch (err) {
      console.error('Error deleting file:', err);
      return false;
    }
  }

  isSupabaseUrl(url: string): boolean {
    return url.includes('supabase.co/storage');
  }
}

export const supabaseStorageService = new SupabaseStorageService();
