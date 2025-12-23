import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL!;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

const imagesToMigrate = [
  'b4218ec0-79a5-42fb-a56a-07035f9bed90',
  '63bc940d-8026-47d6-adf8-997910e421f6',
  'a5492c75-6a0e-42fa-b5e4-b81c18be8937',
  '7f71086b-eea5-48c0-b069-31f7982abf2e',
  '9bf140ea-f793-4a43-9364-013702008d36',
];

async function createBucketIfNotExists() {
  console.log('Checking/creating Supabase Storage bucket...');
  
  const { data: buckets, error: listError } = await supabase.storage.listBuckets();
  
  if (listError) {
    console.error('Error listing buckets:', listError);
    return false;
  }
  
  const existingBucket = buckets?.find(b => b.name === 'uploads');
  
  if (!existingBucket) {
    const { error: createError } = await supabase.storage.createBucket('uploads', {
      public: true,
      fileSizeLimit: 5242880,
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    });
    
    if (createError) {
      console.error('Error creating bucket:', createError);
      return false;
    }
    console.log('Created "uploads" bucket successfully');
  } else {
    console.log('Bucket "uploads" already exists');
  }
  
  return true;
}

async function migrateImage(imageId: string): Promise<boolean> {
  try {
    console.log(`\nMigrating image: ${imageId}`);
    
    const localUrl = `http://localhost:5000/objects/uploads/${imageId}`;
    console.log(`  Fetching from: ${localUrl}`);
    
    const response = await fetch(localUrl);
    
    if (!response.ok) {
      console.error(`  Failed to fetch: ${response.status} ${response.statusText}`);
      return false;
    }
    
    const contentType = response.headers.get('content-type') || 'image/jpeg';
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    console.log(`  Downloaded: ${buffer.length} bytes (${contentType})`);
    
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
    
    console.log(`  Uploaded to Supabase: ${urlData.publicUrl}`);
    return true;
    
  } catch (err) {
    console.error(`  Error migrating ${imageId}:`, err);
    return false;
  }
}

async function main() {
  console.log('=== Image Migration: Replit → Supabase Storage ===\n');
  console.log(`Supabase URL: ${SUPABASE_URL}`);
  console.log(`Images to migrate: ${imagesToMigrate.length}`);
  
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_KEY');
    process.exit(1);
  }
  
  const bucketReady = await createBucketIfNotExists();
  if (!bucketReady) {
    console.error('Failed to create/verify bucket');
    process.exit(1);
  }
  
  let successCount = 0;
  let failCount = 0;
  
  for (const imageId of imagesToMigrate) {
    const success = await migrateImage(imageId);
    if (success) {
      successCount++;
    } else {
      failCount++;
    }
  }
  
  console.log('\n=== Migration Summary ===');
  console.log(`Successful: ${successCount}`);
  console.log(`Failed: ${failCount}`);
  
  if (failCount === 0) {
    console.log('\nAll images migrated successfully!');
    console.log('\nNext step: Update application to use Supabase Storage URLs');
  }
}

main().catch(console.error);
