import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL!;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY!;
const SUPABASE_DATABASE_URL = process.env.SUPABASE_DATABASE_URL!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

const imagesToMigrate = [
  '51503c31-ddf1-4673-8f16-ec7d8ef2734a',
];

async function migrateImage(imageId: string): Promise<boolean> {
  try {
    console.log(`Migrating image: ${imageId}`);
    
    const localUrl = `http://localhost:5000/objects/uploads/${imageId}`;
    const response = await fetch(localUrl);
    
    if (!response.ok) {
      console.error(`  Failed to fetch: ${response.status}`);
      return false;
    }
    
    const contentType = response.headers.get('content-type') || 'image/jpeg';
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    console.log(`  Downloaded: ${buffer.length} bytes`);
    
    const { data, error } = await supabase.storage
      .from('uploads')
      .upload(imageId, buffer, {
        contentType,
        upsert: true
      });
    
    if (error) {
      console.error(`  Upload error:`, error);
      return false;
    }
    
    const { data: urlData } = supabase.storage
      .from('uploads')
      .getPublicUrl(imageId);
    
    console.log(`  Uploaded: ${urlData.publicUrl}`);
    return true;
  } catch (err) {
    console.error(`  Error:`, err);
    return false;
  }
}

async function updateDatabaseUrls() {
  console.log('\n=== Updating image URLs in Supabase database ===\n');
  
  const imageUrlMap: Record<string, string> = {
    '/objects/uploads/b4218ec0-79a5-42fb-a56a-07035f9bed90': 'https://bkrabcixpdvvgpdnnwap.supabase.co/storage/v1/object/public/uploads/b4218ec0-79a5-42fb-a56a-07035f9bed90',
    '/objects/uploads/63bc940d-8026-47d6-adf8-997910e421f6': 'https://bkrabcixpdvvgpdnnwap.supabase.co/storage/v1/object/public/uploads/63bc940d-8026-47d6-adf8-997910e421f6',
    '/objects/uploads/a5492c75-6a0e-42fa-b5e4-b81c18be8937': 'https://bkrabcixpdvvgpdnnwap.supabase.co/storage/v1/object/public/uploads/a5492c75-6a0e-42fa-b5e4-b81c18be8937',
    '/objects/uploads/7f71086b-eea5-48c0-b069-31f7982abf2e': 'https://bkrabcixpdvvgpdnnwap.supabase.co/storage/v1/object/public/uploads/7f71086b-eea5-48c0-b069-31f7982abf2e',
    '/objects/uploads/9bf140ea-f793-4a43-9364-013702008d36': 'https://bkrabcixpdvvgpdnnwap.supabase.co/storage/v1/object/public/uploads/9bf140ea-f793-4a43-9364-013702008d36',
    '/objects/uploads/51503c31-ddf1-4673-8f16-ec7d8ef2734a': 'https://bkrabcixpdvvgpdnnwap.supabase.co/storage/v1/object/public/uploads/51503c31-ddf1-4673-8f16-ec7d8ef2734a',
  };

  const { data: listings, error } = await supabase
    .from('listings')
    .select('id, image_url');

  if (error) {
    console.error('Error fetching listings:', error);
    return;
  }

  console.log(`Found ${listings?.length || 0} listings`);

  let updated = 0;
  for (const listing of listings || []) {
    const oldUrl = listing.image_url;
    if (oldUrl && imageUrlMap[oldUrl]) {
      const newUrl = imageUrlMap[oldUrl];
      console.log(`Updating ${listing.id}: ${oldUrl} → new Supabase URL`);
      
      const { error: updateError } = await supabase
        .from('listings')
        .update({ image_url: newUrl })
        .eq('id', listing.id);
      
      if (updateError) {
        console.error(`  Update error:`, updateError);
      } else {
        updated++;
      }
    }
  }

  console.log(`\nUpdated ${updated} listings with new Supabase URLs`);
}

async function main() {
  console.log('=== Complete Migration: Images + Database URLs ===\n');
  
  for (const imageId of imagesToMigrate) {
    await migrateImage(imageId);
  }
  
  await updateDatabaseUrls();
  
  console.log('\n=== Migration Complete ===');
}

main().catch(console.error);
