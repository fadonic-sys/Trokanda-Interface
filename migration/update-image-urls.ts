import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import { eq, like } from 'drizzle-orm';
import { pgTable, text, varchar } from 'drizzle-orm/pg-core';

const SUPABASE_DATABASE_URL = process.env.SUPABASE_DATABASE_URL!;

const sql = neon(SUPABASE_DATABASE_URL);
const db = drizzle(sql);

const listings = pgTable('listings', {
  id: varchar('id').primaryKey(),
  imageUrl: text('image_url'),
});

const imageUrlMap: Record<string, string> = {
  '/objects/uploads/b4218ec0-79a5-42fb-a56a-07035f9bed90': 'https://bkrabcixpdvvgpdnnwap.supabase.co/storage/v1/object/public/uploads/b4218ec0-79a5-42fb-a56a-07035f9bed90',
  '/objects/uploads/63bc940d-8026-47d6-adf8-997910e421f6': 'https://bkrabcixpdvvgpdnnwap.supabase.co/storage/v1/object/public/uploads/63bc940d-8026-47d6-adf8-997910e421f6',
  '/objects/uploads/a5492c75-6a0e-42fa-b5e4-b81c18be8937': 'https://bkrabcixpdvvgpdnnwap.supabase.co/storage/v1/object/public/uploads/a5492c75-6a0e-42fa-b5e4-b81c18be8937',
  '/objects/uploads/7f71086b-eea5-48c0-b069-31f7982abf2e': 'https://bkrabcixpdvvgpdnnwap.supabase.co/storage/v1/object/public/uploads/7f71086b-eea5-48c0-b069-31f7982abf2e',
  '/objects/uploads/9bf140ea-f793-4a43-9364-013702008d36': 'https://bkrabcixpdvvgpdnnwap.supabase.co/storage/v1/object/public/uploads/9bf140ea-f793-4a43-9364-013702008d36',
  '/objects/uploads/51503c31-ddf1-4673-8f16-ec7d8ef2734a': 'https://bkrabcixpdvvgpdnnwap.supabase.co/storage/v1/object/public/uploads/51503c31-ddf1-4673-8f16-ec7d8ef2734a',
};

async function main() {
  console.log('=== Updating image URLs in Supabase database ===\n');
  
  const allListings = await db.select().from(listings);
  console.log(`Found ${allListings.length} listings\n`);
  
  let updated = 0;
  
  for (const listing of allListings) {
    if (listing.imageUrl && imageUrlMap[listing.imageUrl]) {
      const newUrl = imageUrlMap[listing.imageUrl];
      console.log(`Updating: ${listing.imageUrl}`);
      console.log(`      To: ${newUrl}\n`);
      
      await db.update(listings)
        .set({ imageUrl: newUrl })
        .where(eq(listings.id, listing.id));
      
      updated++;
    }
  }
  
  console.log(`\n=== Updated ${updated} image URLs ===`);
}

main().catch(console.error);
