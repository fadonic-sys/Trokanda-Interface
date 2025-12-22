import { Storage, File } from "@google-cloud/storage";
import fs from "fs";
import path from "path";
import { db } from "./db";
import { listings, listingDocuments } from "@shared/schema";
import { eq, like, or, isNull, not } from "drizzle-orm";

const REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";
const ACL_POLICY_METADATA_KEY = "custom:aclPolicy";

const storage = new Storage({
  credentials: {
    audience: "replit",
    subject_token_type: "access_token",
    token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
    type: "external_account",
    credential_source: {
      url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
      format: {
        type: "json",
        subject_token_field_name: "access_token",
      },
    },
    universe_domain: "googleapis.com",
  },
  projectId: "",
});

async function getPresignedUploadURL(): Promise<string> {
  const privateObjectDir = process.env.PRIVATE_OBJECT_DIR || "";
  if (!privateObjectDir) {
    throw new Error("PRIVATE_OBJECT_DIR not set");
  }

  const objectId = crypto.randomUUID();
  const fullPath = `${privateObjectDir}/uploads/${objectId}`;
  
  const pathParts = fullPath.startsWith("/") ? fullPath.slice(1).split("/") : fullPath.split("/");
  const bucketName = pathParts[0];
  const objectName = pathParts.slice(1).join("/");

  const request = {
    bucket_name: bucketName,
    object_name: objectName,
    method: "PUT",
    expires_at: new Date(Date.now() + 900 * 1000).toISOString(),
  };
  
  const response = await fetch(
    `${REPLIT_SIDECAR_ENDPOINT}/object-storage/signed-object-url`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    }
  );
  
  if (!response.ok) {
    throw new Error(`Failed to sign object URL: ${response.status}`);
  }

  const { signed_url } = await response.json();
  return signed_url;
}

function normalizeObjectPath(rawPath: string): string {
  if (!rawPath.startsWith("https://storage.googleapis.com/")) {
    return rawPath;
  }

  const url = new URL(rawPath);
  const rawObjectPath = url.pathname;

  let objectEntityDir = process.env.PRIVATE_OBJECT_DIR || "";
  if (!objectEntityDir.endsWith("/")) {
    objectEntityDir = `${objectEntityDir}/`;
  }

  if (!rawObjectPath.startsWith(objectEntityDir)) {
    return rawObjectPath;
  }

  const entityId = rawObjectPath.slice(objectEntityDir.length);
  return `/objects/${entityId}`;
}

async function setPublicAclPolicy(objectPath: string, ownerId: string): Promise<void> {
  try {
    // Get the file from object storage
    let entityDir = process.env.PRIVATE_OBJECT_DIR || "";
    if (!entityDir.endsWith("/")) {
      entityDir = `${entityDir}/`;
    }
    
    // Extract entity ID from /objects/uploads/uuid format
    const parts = objectPath.slice(1).split("/");
    const entityId = parts.slice(1).join("/");
    const objectEntityPath = `${entityDir}${entityId}`;
    
    const pathParts = objectEntityPath.startsWith("/") 
      ? objectEntityPath.slice(1).split("/") 
      : objectEntityPath.split("/");
    const bucketName = pathParts[0];
    const objectName = pathParts.slice(1).join("/");
    
    const bucket = storage.bucket(bucketName);
    const file = bucket.file(objectName);
    
    const [exists] = await file.exists();
    if (!exists) {
      console.log(`  File not found in storage: ${objectPath}`);
      return;
    }
    
    // Set public ACL policy
    const aclPolicy = {
      owner: ownerId,
      visibility: "public",
    };
    
    await file.setMetadata({
      metadata: {
        [ACL_POLICY_METADATA_KEY]: JSON.stringify(aclPolicy),
      },
    });
    
    console.log(`  ACL set to public for ${objectPath}`);
  } catch (error) {
    console.error(`  Error setting ACL for ${objectPath}:`, error);
  }
}

async function setAclForExistingCloudFiles() {
  console.log("\nSetting ACL policies for existing cloud files...");
  
  const cloudListings = await db.select().from(listings).where(
    like(listings.imageUrl, "/objects/%")
  );
  
  console.log(`Found ${cloudListings.length} listings with cloud storage URLs`);
  
  for (const listing of cloudListings) {
    if (!listing.imageUrl) continue;
    
    console.log(`Setting ACL for: ${listing.imageUrl}`);
    await setPublicAclPolicy(listing.imageUrl, listing.sellerId);
  }
}

async function migrateLocalFilesToCloud() {
  console.log("Starting migration of local files to cloud storage...");
  
  const imagesDir = path.join(process.cwd(), "uploads", "images");
  
  if (!fs.existsSync(imagesDir)) {
    console.log("No local images directory found. Nothing to migrate.");
    return;
  }
  
  const files = fs.readdirSync(imagesDir);
  console.log(`Found ${files.length} local files to migrate`);
  
  const allListings = await db.select().from(listings).where(
    like(listings.imageUrl, "/api/images/%")
  );
  
  console.log(`Found ${allListings.length} listings with local image URLs`);
  
  let migratedCount = 0;
  let errorCount = 0;
  
  for (const listing of allListings) {
    if (!listing.imageUrl || !listing.imageUrl.startsWith("/api/images/")) {
      continue;
    }
    
    const filename = listing.imageUrl.replace("/api/images/", "");
    const localPath = path.join(imagesDir, filename);
    
    if (!fs.existsSync(localPath)) {
      console.log(`File not found locally: ${filename}, skipping...`);
      continue;
    }
    
    try {
      console.log(`Migrating: ${filename}`);
      
      const fileBuffer = fs.readFileSync(localPath);
      const ext = path.extname(filename).toLowerCase();
      const mimeTypes: Record<string, string> = {
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png",
        ".webp": "image/webp",
      };
      const contentType = mimeTypes[ext] || "application/octet-stream";
      
      const uploadURL = await getPresignedUploadURL();
      
      const uploadResponse = await fetch(uploadURL, {
        method: "PUT",
        body: fileBuffer,
        headers: { "Content-Type": contentType },
      });
      
      if (!uploadResponse.ok) {
        throw new Error(`Upload failed: ${uploadResponse.status}`);
      }
      
      const objectPath = normalizeObjectPath(uploadURL);
      
      await db.update(listings)
        .set({ imageUrl: objectPath })
        .where(eq(listings.id, listing.id));
      
      console.log(`  Migrated ${filename} -> ${objectPath}`);
      migratedCount++;
      
    } catch (error) {
      console.error(`  Error migrating ${filename}:`, error);
      errorCount++;
    }
  }
  
  console.log(`\nMigration complete:`);
  console.log(`  Migrated: ${migratedCount}`);
  console.log(`  Errors: ${errorCount}`);
  
  // Set ACL for any files that were migrated
  await setAclForExistingCloudFiles();
}

async function migrateListingDocumentsToCloud() {
  console.log("\nMigrating listing documents to cloud storage...");
  
  // Find all listing documents with local file paths
  const localDocs = await db.select().from(listingDocuments).where(
    not(like(listingDocuments.filePath, "/objects/%"))
  );
  
  console.log(`Found ${localDocs.length} listing documents with local file paths`);
  
  let migratedCount = 0;
  let errorCount = 0;
  
  for (const doc of localDocs) {
    if (!doc.filePath || doc.filePath.startsWith("/objects/")) {
      continue;
    }
    
    // Check if file exists locally
    const localPath = doc.filePath;
    if (!fs.existsSync(localPath)) {
      console.log(`  File not found locally: ${localPath}, skipping...`);
      continue;
    }
    
    try {
      console.log(`Migrating document: ${doc.originalName}`);
      
      const fileBuffer = fs.readFileSync(localPath);
      const contentType = doc.mimeType || "application/octet-stream";
      
      const uploadURL = await getPresignedUploadURL();
      
      const uploadResponse = await fetch(uploadURL, {
        method: "PUT",
        body: fileBuffer,
        headers: { "Content-Type": contentType },
      });
      
      if (!uploadResponse.ok) {
        throw new Error(`Upload failed: ${uploadResponse.status}`);
      }
      
      const objectPath = normalizeObjectPath(uploadURL);
      // objectPath is already normalized to /objects/uploads/uuid
      const cloudFilePath = objectPath;
      
      // Update database with cloud path
      await db.update(listingDocuments)
        .set({ 
          filePath: cloudFilePath,
          filename: path.basename(objectPath)
        })
        .where(eq(listingDocuments.id, doc.id));
      
      console.log(`  Migrated ${doc.originalName} -> ${cloudFilePath}`);
      migratedCount++;
      
    } catch (error) {
      console.error(`  Error migrating ${doc.originalName}:`, error);
      errorCount++;
    }
  }
  
  console.log(`\nDocument migration complete:`);
  console.log(`  Migrated: ${migratedCount}`);
  console.log(`  Errors: ${errorCount}`);
}

async function main() {
  await migrateLocalFilesToCloud();
  await migrateListingDocumentsToCloud();
  // Set ACL for all cloud files
  await setAclForExistingCloudFiles();
}

main().catch(console.error);
