import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertListingSchema, insertMessageSchema, insertDisputeSchema, listings, listingDocuments, favorites, type Listing } from "@shared/schema";
import { z } from "zod";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";
import { stripeService, calculateFees, COMMISSION } from "./stripeService";
import { getStripePublishableKey } from "./stripeClient";
import multer from "multer";
import path from "path";
import fs from "fs";
import { ObjectStorageService, ObjectNotFoundError, registerObjectStorageRoutes } from "./replit_integrations/object_storage";
import { supabaseStorageService } from "./supabaseStorageService";
import { sendPushNotification, getNotificationPayload, type NotificationType } from "./push-service";
import { handleSupportChat, validateChatRequest } from "./ai/chat";

// Simple in-memory cache for listings (TTL: 30 seconds)
interface CacheEntry<T> {
  data: T;
  timestamp: number;
}
const listingsCache: Map<string, CacheEntry<any>> = new Map();
const CACHE_TTL = 30 * 1000; // 30 seconds

function getCachedListings(key: string): any | null {
  const entry = listingsCache.get(key);
  if (entry && Date.now() - entry.timestamp < CACHE_TTL) {
    return entry.data;
  }
  listingsCache.delete(key);
  return null;
}

function setCachedListings(key: string, data: any): void {
  listingsCache.set(key, { data, timestamp: Date.now() });
}

export function invalidateListingsCache(): void {
  listingsCache.clear();
}

// Initialize object storage service (legacy - kept for backward compatibility)
const objectStorageService = new ObjectStorageService();

// Fallback to local uploads directory for legacy files
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const imagesDir = path.join(process.cwd(), "uploads", "images");
if (!fs.existsSync(imagesDir)) {
  fs.mkdirSync(imagesDir, { recursive: true });
}

// Use memory storage for multer - we'll upload to cloud storage
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB for images
  fileFilter: (req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Type de fichier invalide. Seuls JPG, PNG et WebP sont acceptés."));
    }
  }
});

// Document upload using memory storage
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ["application/pdf", "image/jpeg", "image/png", "image/jpg"];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type. Only PDF, JPG, and PNG are allowed."));
    }
  }
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await setupAuth(app);
  
  // Register object storage routes
  registerObjectStorageRoutes(app);

  // Support Chat API endpoint
  app.post("/api/support/chat", async (req: any, res) => {
    try {
      const validation = validateChatRequest(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error });
      }
      
      const userId = req.user?.claims?.sub;
      const ip = req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown";
      const identifier = userId || `ip_${ip}`;
      
      const response = await handleSupportChat(validation.data.messages, identifier);
      
      res.json({ response });
    } catch (error) {
      console.error("[support-chat] Error:", error);
      res.status(500).json({ error: "Failed to process chat request" });
    }
  });

  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.get('/api/users/:id', async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      // Return public info only
      res.json({
        id: user.id,
        name: user.name,
        avatarUrl: user.avatarUrl,
        country: user.country,
        createdAt: user.createdAt,
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Image upload endpoint for listings - uses Supabase Storage
  app.post("/api/upload/image", isAuthenticated, imageUpload.single("image"), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "Aucune image uploadée" });
      }
      
      // Upload to Supabase Storage
      const imageUrl = await supabaseStorageService.uploadImage(
        req.file.buffer,
        req.file.mimetype
      );
      
      res.json({ 
        success: true, 
        imageUrl,
        filename: imageUrl.split('/').pop(),
        message: "Image uploadée avec succès" 
      });
    } catch (error) {
      console.error("Error uploading image:", error);
      res.status(500).json({ message: "Erreur lors de l'upload de l'image" });
    }
  });

  // Serve uploaded images - check cloud storage first, then fallback to local
  app.get("/api/images/:filename", async (req, res) => {
    // Sanitize filename to prevent path traversal attacks
    const sanitizedFilename = path.basename(req.params.filename);
    
    // Reject if filename was modified (contained path separators)
    if (sanitizedFilename !== req.params.filename) {
      return res.status(400).json({ message: "Nom de fichier invalide" });
    }
    
    // Only allow image file extensions
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
    const ext = path.extname(sanitizedFilename).toLowerCase();
    if (!allowedExtensions.includes(ext)) {
      return res.status(400).json({ message: "Type de fichier non autorisé" });
    }
    
    // Try to serve from local filesystem (legacy files)
    const filePath = path.join(imagesDir, sanitizedFilename);
    
    if (fs.existsSync(filePath)) {
      return res.sendFile(filePath);
    }
    
    return res.status(404).json({ message: "Image non trouvée" });
  });

  app.get("/api/listings", async (req, res) => {
    try {
      const { type, destination, minPrice, maxPrice, status, dateFrom, dateTo } = req.query;
      const filters: any = {};
      
      if (type) filters.type = type as string;
      if (destination) filters.destination = destination as string;
      if (minPrice) filters.minPrice = parseFloat(minPrice as string);
      if (maxPrice) filters.maxPrice = parseFloat(maxPrice as string);
      if (status) filters.status = status as string;
      if (dateFrom) filters.dateFrom = dateFrom as string;
      if (dateTo) filters.dateTo = dateTo as string;
      
      // Generate cache key from filters
      const cacheKey = JSON.stringify(filters);
      const cached = getCachedListings(cacheKey);
      
      if (cached) {
        return res.json(cached);
      }
      
      const listings = await storage.getListings(filters);
      setCachedListings(cacheKey, listings);
      res.json(listings);
    } catch (error) {
      console.error("Error fetching listings:", error);
      res.status(500).json({ message: "Failed to fetch listings" });
    }
  });

  // Flexible search endpoint with STRICT filtering
  // Only returns listings that actually match the criteria
  // Returns empty array if no match -> frontend shows no-results message
  app.get("/api/listings/flexible", async (req, res) => {
    try {
      const { departure, period, month, budget, bestOnly, types, countries } = req.query;
      
      const budgetMax = parseFloat(budget as string) || 1500;
      const typeFilter = types ? (types as string).split(",").filter(Boolean) : [];
      const countryFilter = countries ? (countries as string).split(",").filter(Boolean) : [];
      
      console.log(`[flexible-search] Strict filtering - Budget: ${budgetMax}€, Period: ${period}, Month: ${month}`);
      
      // Get all active listings
      const allListings = await storage.getListings({ status: "active" });
      console.log(`[flexible-search] Total active listings: ${allListings.length}`);
      
      // STRICT FILTER 1: Budget (REQUIRED - no tolerance for flexible search)
      let strictFiltered = allListings.filter(listing => {
        const price = parseFloat(listing.sellingPrice);
        return price <= budgetMax;
      });
      console.log(`[flexible-search] After strict budget filter (${budgetMax}€): ${strictFiltered.length} remain`);
      
      // STRICT FILTER 2: Type filter (if specified)
      if (typeFilter.length > 0) {
        strictFiltered = strictFiltered.filter(l => typeFilter.includes(l.type));
        console.log(`[flexible-search] After type filter: ${strictFiltered.length} remain`);
      }
      
      // STRICT FILTER 3: Country filter (if specified)
      if (countryFilter.length > 0) {
        strictFiltered = strictFiltered.filter(l => {
          const dest = l.destination.toLowerCase();
          return countryFilter.some(c => dest.includes(c.toLowerCase()));
        });
        console.log(`[flexible-search] After country filter: ${strictFiltered.length} remain`);
      }
      
      // STRICT FILTER 4: Period/Month filter (if specified)
      if (period === "month" && month && month !== "best") {
        const monthMap: Record<string, number> = {
          "01": 0, "02": 1, "03": 2, "04": 3, "05": 4, "06": 5,
          "07": 6, "08": 7, "09": 8, "10": 9, "11": 10, "12": 11
        };
        const targetMonth = monthMap[month as string];
        
        if (targetMonth !== undefined) {
          strictFiltered = strictFiltered.filter(listing => {
            const travelDate = listing.travelDate;
            if (!travelDate) return false;
            
            // Try multiple date formats
            // Format: DD/MM/YYYY or DD/MM/YY
            let dateMatch = travelDate.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
            if (dateMatch) {
              const listingMonth = parseInt(dateMatch[2]) - 1;
              return listingMonth === targetMonth;
            }
            
            // Format: "XX janv. 2025" or "XX déc. - XX déc. 2025"
            const monthNames = ["janv", "févr", "mars", "avr", "mai", "juin", "juil", "août", "sept", "oct", "nov", "déc"];
            for (let i = 0; i < monthNames.length; i++) {
              if (travelDate.toLowerCase().includes(monthNames[i])) {
                return i === targetMonth;
              }
            }
            
            return false;
          });
          console.log(`[flexible-search] After month filter (${month}): ${strictFiltered.length} remain`);
        }
      }
      
      // If no listings match strict criteria, return empty array
      // Frontend will show the no-results message with action buttons
      if (strictFiltered.length === 0) {
        console.log(`[flexible-search] No matches found - returning empty array`);
        return res.json([]);
      }
      
      // Now score the remaining listings for sorting
      const scoredListings = strictFiltered.map(listing => {
        let totalScore = 0;
        const badges: string[] = [];
        
        const price = parseFloat(listing.sellingPrice);
        const originalPrice = parseFloat(listing.originalPrice);
        const discountPercent = ((originalPrice - price) / originalPrice) * 100;
        
        // Budget efficiency score
        const budgetEfficiency = ((budgetMax - price) / budgetMax) * 100;
        if (budgetEfficiency >= 50) {
          totalScore += 25;
          badges.push("Excellent rapport budget");
        } else if (budgetEfficiency >= 25) {
          totalScore += 15;
        } else {
          totalScore += 5;
        }
        
        // Discount score
        if (discountPercent >= 30) {
          totalScore += 30;
          badges.push(`-${Math.round(discountPercent)}% de réduction`);
        } else if (discountPercent >= 15) {
          totalScore += 15;
          badges.push(`-${Math.round(discountPercent)}% de réduction`);
        }
        
        // Period match badge
        if (period === "weekend") {
          badges.push("Parfait pour un week-end");
          totalScore += 20;
        } else if (period === "week") {
          badges.push("Idéal pour une semaine");
          totalScore += 20;
        } else if (period === "month") {
          badges.push("Correspond à votre période");
          totalScore += 20;
        }
        
        // Proximity score (basic)
        const dest = listing.destination.toLowerCase();
        const dep = (departure as string || "").toLowerCase();
        if (dep && (dest.includes("france") || dest.includes("paris"))) {
          if (dep.includes("france") || dep.includes("paris")) {
            totalScore += 15;
            badges.push("Proche de vous");
          }
        }
        
        return {
          ...listing,
          relevanceScore: totalScore,
          badges: badges.slice(0, 3),
        };
      });
      
      // Sort by relevance score
      scoredListings.sort((a, b) => b.relevanceScore - a.relevanceScore);
      
      // Filter by bestOnly if specified (minimum score threshold)
      let results = scoredListings;
      if (bestOnly === "true") {
        results = scoredListings.filter(l => l.relevanceScore >= 40);
        // If bestOnly filters everything, return empty for no-results message
        if (results.length === 0) {
          console.log(`[flexible-search] bestOnly filtered all - returning empty array`);
          return res.json([]);
        }
      }
      
      console.log(`[flexible-search] Returning ${Math.min(results.length, 24)} results`);
      res.json(results.slice(0, 24));
    } catch (error) {
      console.error("Error fetching flexible listings:", error);
      res.status(500).json({ message: "Failed to fetch flexible listings" });
    }
  });

  app.get("/api/listings/:id", async (req, res) => {
    try {
      const listing = await storage.getListing(req.params.id);
      if (!listing) {
        return res.status(404).json({ message: "Listing not found" });
      }
      
      const seller = await storage.getUser(listing.sellerId);
      res.json({ ...listing, seller });
    } catch (error) {
      console.error("Error fetching listing:", error);
      res.status(500).json({ message: "Failed to fetch listing" });
    }
  });

  app.post("/api/listings", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = insertListingSchema.parse({
        ...req.body,
        sellerId: userId,
      });
      
      const listing = await storage.createListing(validatedData);
      invalidateListingsCache();
      res.status(201).json(listing);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating listing:", error);
      res.status(500).json({ message: "Failed to create listing" });
    }
  });

  app.patch("/api/listings/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const listing = await storage.getListing(req.params.id);
      
      if (!listing) {
        return res.status(404).json({ message: "Listing not found" });
      }
      
      if (listing.sellerId !== userId) {
        return res.status(403).json({ message: "Not authorized" });
      }
      
      const updated = await storage.updateListing(req.params.id, req.body);
      invalidateListingsCache();
      res.json(updated);
    } catch (error) {
      console.error("Error updating listing:", error);
      res.status(500).json({ message: "Failed to update listing" });
    }
  });

  app.delete("/api/listings/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const listing = await storage.getListing(req.params.id);
      
      if (!listing) {
        return res.status(404).json({ message: "Listing not found" });
      }
      
      if (listing.sellerId !== userId) {
        return res.status(403).json({ message: "Not authorized" });
      }
      
      await storage.deleteListing(req.params.id);
      invalidateListingsCache();
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting listing:", error);
      res.status(500).json({ message: "Failed to delete listing" });
    }
  });

  // Resubmit a rejected listing for moderation
  app.post("/api/listings/:id/resubmit", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const listing = await storage.getListing(req.params.id);
      
      if (!listing) {
        return res.status(404).json({ message: "Annonce non trouvée" });
      }
      
      if (listing.sellerId !== userId) {
        return res.status(403).json({ message: "Non autorisé" });
      }
      
      if (listing.moderationStatus !== "rejected") {
        return res.status(400).json({ message: "Seules les annonces rejetées peuvent être resoumises" });
      }
      
      // Reset moderation status to pending_review for re-review
      // Keep status as-is (cancelled) - admin will set to active upon approval
      const updated = await storage.updateListing(req.params.id, {
        moderationStatus: "pending_review",
        rejectionReason: null,
        moderatedBy: null,
        moderatedAt: null,
      } as any);
      invalidateListingsCache();
      
      res.json({ success: true, listing: updated });
    } catch (error) {
      console.error("Error resubmitting listing:", error);
      res.status(500).json({ message: "Erreur lors de la resoumission" });
    }
  });

  app.get("/api/my-listings", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const listings = await storage.getListingsBySeller(userId);
      res.json(listings);
    } catch (error) {
      console.error("Error fetching user listings:", error);
      res.status(500).json({ message: "Failed to fetch listings" });
    }
  });

  app.get("/api/transactions", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transactions = await storage.getTransactionsByUser(userId);
      
      const transactionsWithDetails = await Promise.all(
        transactions.map(async (t) => {
          const listing = await storage.getListing(t.listingId);
          const otherUserId = t.buyerId === userId ? t.sellerId : t.buyerId;
          const otherUser = await storage.getUser(otherUserId);
          return {
            ...t,
            listing,
            otherUser,
            isSeller: t.sellerId === userId,
          };
        })
      );
      
      res.json(transactionsWithDetails);
    } catch (error) {
      console.error("Error fetching transactions:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  app.get("/api/conversations", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversations = await storage.getConversations(userId);
      
      const conversationsWithDetails = await Promise.all(
        conversations.map(async (c) => {
          const user = await storage.getUser(c.userId);
          let listing;
          if (c.lastMessage.listingId) {
            listing = await storage.getListing(c.lastMessage.listingId);
          }
          return {
            user,
            listing,
            lastMessage: c.lastMessage,
          };
        })
      );
      
      res.json(conversationsWithDetails);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  app.get("/api/messages/:userId", isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user.claims.sub;
      const otherUserId = req.params.userId;
      const listingId = req.query.listingId as string | undefined;
      
      const messages = await storage.getMessages(currentUserId, otherUserId, listingId);
      
      await storage.markMessagesAsRead(currentUserId, otherUserId);
      
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post("/api/messages", isAuthenticated, async (req: any, res) => {
    try {
      const senderId = req.user.claims.sub;
      const validatedData = insertMessageSchema.parse({
        ...req.body,
        senderId,
      });
      
      const message = await storage.createMessage(validatedData);
      
      // Create notification for the receiver
      try {
        const sender = await storage.getUser(senderId);
        const senderName = sender?.name || "Un utilisateur";
        const listingId = validatedData.listingId;
        
        // Build action URL to messagerie with conversation params
        let actionUrl = `/messagerie?userId=${senderId}`;
        if (listingId) {
          actionUrl += `&listingId=${listingId}`;
        }
        
        await storage.createNotification({
          userId: validatedData.receiverId,
          type: "new_message",
          title: "Nouveau message",
          message: `${senderName} vous a envoyé un message`,
          actionUrl,
        });

        // Send push notification
        const pushPayload = getNotificationPayload('new_message', {
          senderName,
          listingId,
        });
        sendPushNotification(validatedData.receiverId, pushPayload).catch(console.error);
      } catch (notifError) {
        console.error("Error creating message notification:", notifError);
      }
      
      res.status(201).json(message);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating message:", error);
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  app.get("/api/favorites", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const favorites = await storage.getFavorites(userId);
      res.json(favorites);
    } catch (error) {
      console.error("Error fetching favorites:", error);
      res.status(500).json({ message: "Failed to fetch favorites" });
    }
  });

  app.post("/api/favorites/:listingId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const listingId = req.params.listingId;
      
      const isFavorite = await storage.isFavorite(userId, listingId);
      if (isFavorite) {
        return res.status(400).json({ message: "Already in favorites" });
      }
      
      const favorite = await storage.addFavorite(userId, listingId);
      res.status(201).json(favorite);
    } catch (error) {
      console.error("Error adding favorite:", error);
      res.status(500).json({ message: "Failed to add favorite" });
    }
  });

  app.delete("/api/favorites/:listingId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const listingId = req.params.listingId;
      
      await storage.removeFavorite(userId, listingId);
      res.status(204).send();
    } catch (error) {
      console.error("Error removing favorite:", error);
      res.status(500).json({ message: "Failed to remove favorite" });
    }
  });

  app.get("/api/favorites/:listingId/check", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const listingId = req.params.listingId;
      
      const isFavorite = await storage.isFavorite(userId, listingId);
      res.json({ isFavorite });
    } catch (error) {
      console.error("Error checking favorite:", error);
      res.status(500).json({ message: "Failed to check favorite" });
    }
  });

  app.get("/api/dashboard/stats", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      const listings = await storage.getListingsBySeller(userId);
      const transactions = await storage.getTransactionsByUser(userId);
      
      const activeListings = listings.filter(l => l.status === "active").length;
      const totalSales = transactions
        .filter(t => t.sellerId === userId && t.status === "completed")
        .reduce((sum, t) => sum + parseFloat(t.amount || "0"), 0);
      const totalPurchases = transactions
        .filter(t => t.buyerId === userId && t.status === "completed")
        .reduce((sum, t) => sum + parseFloat(t.amount || "0"), 0);
      const pendingCount = transactions.filter(t => t.status === "pending").length;
      
      const months = ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Août", "Sep", "Oct", "Nov", "Déc"];
      const currentMonth = new Date().getMonth();
      const monthlyData = [];
      for (let i = 5; i >= 0; i--) {
        const monthIdx = (currentMonth - i + 12) % 12;
        const monthName = months[monthIdx];
        const monthTransactions = transactions.filter(t => {
          const tDate = new Date(t.createdAt || Date.now());
          return tDate.getMonth() === monthIdx && t.status === "completed";
        });
        monthlyData.push({
          month: monthName,
          sales: monthTransactions.filter(t => t.sellerId === userId).reduce((sum, t) => sum + parseFloat(t.amount || "0"), 0),
          purchases: monthTransactions.filter(t => t.buyerId === userId).reduce((sum, t) => sum + parseFloat(t.amount || "0"), 0),
        });
      }
      
      const typeDistribution = [
        { name: "Vols", value: listings.filter(l => l.type === "flight").length },
        { name: "Hôtels", value: listings.filter(l => l.type === "hotel").length },
        { name: "Activités", value: listings.filter(l => l.type === "activity").length },
      ];
      
      res.json({
        activeListings,
        totalSales,
        totalPurchases,
        pendingCount,
        monthlyData,
        typeDistribution,
      });
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Stripe payment routes
  app.get("/api/stripe/config", async (req, res) => {
    try {
      const publishableKey = await getStripePublishableKey();
      res.json({ 
        publishableKey,
        commission: COMMISSION,
      });
    } catch (error) {
      console.error("Error getting Stripe config:", error);
      res.status(500).json({ message: "Failed to get Stripe configuration" });
    }
  });

  app.get("/api/listings/:id/fees", async (req, res) => {
    try {
      const listing = await storage.getListing(req.params.id);
      if (!listing) {
        return res.status(404).json({ message: "Listing not found" });
      }
      
      const fees = calculateFees(parseFloat(listing.sellingPrice));
      res.json(fees);
    } catch (error) {
      console.error("Error calculating fees:", error);
      res.status(500).json({ message: "Failed to calculate fees" });
    }
  });

  app.post("/api/checkout/create-payment-intent", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { listingId } = req.body;
      
      if (!listingId) {
        return res.status(400).json({ message: "Listing ID is required" });
      }

      const result = await stripeService.createPaymentIntent(listingId, userId);
      res.json(result);
    } catch (error: any) {
      console.error("Error creating payment intent:", error);
      res.status(400).json({ message: error.message || "Failed to create payment" });
    }
  });

  app.post("/api/checkout/confirm", isAuthenticated, async (req: any, res) => {
    try {
      const { paymentIntentId } = req.body;
      
      if (!paymentIntentId) {
        return res.status(400).json({ message: "Payment intent ID is required" });
      }

      const result = await stripeService.confirmPayment(paymentIntentId);
      res.json(result);
    } catch (error: any) {
      console.error("Error confirming payment:", error);
      res.status(400).json({ message: error.message || "Failed to confirm payment" });
    }
  });

  // ============================================
  // WALLET ENDPOINTS
  // ============================================

  // Get wallet configuration (including KYC threshold)
  app.get("/api/wallet/config", async (req: any, res) => {
    const { KYC_WITHDRAWAL_THRESHOLD } = await import("@shared/schema");
    res.json({
      kycWithdrawalThreshold: KYC_WITHDRAWAL_THRESHOLD,
      currency: "EUR",
      minWithdrawal: 10,
      withdrawalFee: 0,
    });
  });

  // Get user's wallet
  app.get("/api/wallet", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const wallet = await storage.getOrCreateWallet(userId);
      res.json(wallet);
    } catch (error: any) {
      console.error("Error fetching wallet:", error);
      res.status(500).json({ message: "Failed to fetch wallet" });
    }
  });

  // Get wallet transactions
  app.get("/api/wallet/transactions", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const wallet = await storage.getWallet(userId);
      
      if (!wallet) {
        return res.json({ transactions: [], total: 0 });
      }
      
      const limit = parseInt(req.query.limit as string) || 50;
      const offset = parseInt(req.query.offset as string) || 0;
      
      const result = await storage.getWalletTransactions(wallet.id, limit, offset);
      res.json(result);
    } catch (error: any) {
      console.error("Error fetching wallet transactions:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  // Check withdrawal eligibility
  app.post("/api/wallet/check-withdrawal", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { amount } = req.body;
      
      if (!amount || amount <= 0) {
        return res.status(400).json({ message: "Invalid amount" });
      }
      
      const result = await storage.canWithdraw(userId, amount);
      res.json(result);
    } catch (error: any) {
      console.error("Error checking withdrawal eligibility:", error);
      res.status(500).json({ message: "Failed to check withdrawal eligibility" });
    }
  });

  // Request withdrawal
  app.post("/api/wallet/withdraw", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { amount, bankAccountHolder, bankIban, bankBic, bankCountry } = req.body;
      
      if (!amount || amount <= 0) {
        return res.status(400).json({ message: "Invalid amount" });
      }
      
      // Check if user can withdraw
      const canWithdrawResult = await storage.canWithdraw(userId, amount);
      if (!canWithdrawResult.allowed) {
        return res.status(403).json(canWithdrawResult);
      }
      
      const wallet = await storage.getWallet(userId);
      if (!wallet) {
        return res.status(400).json({ message: "No wallet found" });
      }
      
      // Create withdrawal request
      const withdrawal = await storage.createWithdrawalRequest({
        userId,
        walletId: wallet.id,
        amount: amount.toString(),
        bankAccountHolder,
        bankIban,
        bankBic,
        bankCountry,
        kycRequired: amount >= 500,
      });
      
      // Debit the wallet
      await storage.debitWallet(userId, amount, "withdrawal", withdrawal.id, "withdrawal", `Demande de retrait #${withdrawal.id.slice(0, 8)}`);
      
      res.json({ success: true, withdrawal });
    } catch (error: any) {
      console.error("Error processing withdrawal:", error);
      res.status(500).json({ message: error.message || "Failed to process withdrawal" });
    }
  });

  // Get user's withdrawal requests
  app.get("/api/wallet/withdrawals", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const withdrawals = await storage.getUserWithdrawalRequests(userId);
      res.json(withdrawals);
    } catch (error: any) {
      console.error("Error fetching withdrawals:", error);
      res.status(500).json({ message: "Failed to fetch withdrawals" });
    }
  });

  // Legacy Stripe Connect endpoints - redirect to wallet
  app.post("/api/stripe/create-connect-account", isAuthenticated, async (req: any, res) => {
    res.status(410).json({ 
      message: "Cette fonctionnalité a été remplacée par le système de portefeuille TROKANDA. Consultez votre portefeuille pour gérer vos gains.",
      redirect: "/wallet"
    });
  });

  app.post("/api/stripe/create-account-link", isAuthenticated, async (req: any, res) => {
    res.status(410).json({ 
      message: "Cette fonctionnalité a été remplacée par le système de portefeuille TROKANDA.",
      redirect: "/wallet"
    });
  });

  app.get("/api/stripe/account-status", isAuthenticated, async (req: any, res) => {
    // Return a response that won't break existing UI but indicates the old system is deprecated
    res.json({ 
      hasAccount: false,
      isComplete: false,
      deprecated: true,
      message: "Le système de vérification vendeur a été remplacé par le portefeuille TROKANDA."
    });
  });

  // Create payment intent - now uses standard Stripe (platform holds funds, credits wallet on completion)
  app.post("/api/checkout/create-connect-payment-intent", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { listingId } = req.body;
      
      if (!listingId) {
        return res.status(400).json({ message: "Listing ID is required" });
      }

      const listing = await storage.getListing(listingId);
      if (!listing) {
        return res.status(404).json({ message: "Listing not found" });
      }
      
      // Always use standard payment intent - seller funds go to wallet
      const result = await stripeService.createPaymentIntent(listingId, userId);
      res.json({ ...result, useConnect: false, useWallet: true });
    } catch (error: any) {
      console.error("Error creating payment intent:", error);
      res.status(400).json({ message: error.message || "Failed to create payment" });
    }
  });

  // Transaction management routes
  app.get("/api/transactions/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transaction = await storage.getTransaction(req.params.id);
      
      if (!transaction) {
        return res.status(404).json({ message: "Transaction not found" });
      }
      
      if (transaction.buyerId !== userId && transaction.sellerId !== userId) {
        return res.status(403).json({ message: "Not authorized" });
      }
      
      const listing = await storage.getListing(transaction.listingId);
      const buyer = await storage.getUser(transaction.buyerId);
      const seller = await storage.getUser(transaction.sellerId);
      const dispute = await storage.getDisputeByTransaction(transaction.id);
      
      res.json({
        ...transaction,
        listing,
        buyer,
        seller,
        dispute,
        isSeller: transaction.sellerId === userId,
      });
    } catch (error) {
      console.error("Error fetching transaction:", error);
      res.status(500).json({ message: "Failed to fetch transaction" });
    }
  });

  app.patch("/api/transactions/:id/validate", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transaction = await storage.getTransaction(req.params.id);
      
      if (!transaction) {
        return res.status(404).json({ message: "Transaction not found" });
      }
      
      if (transaction.sellerId !== userId) {
        return res.status(403).json({ message: "Not authorized" });
      }
      
      if (transaction.status !== "pending") {
        return res.status(400).json({ message: "Transaction cannot be validated in current status" });
      }
      
      const updated = await storage.updateTransactionValidation(req.params.id);
      res.json(updated);
    } catch (error) {
      console.error("Error validating transaction:", error);
      res.status(500).json({ message: "Failed to validate transaction" });
    }
  });

  app.patch("/api/transactions/:id/complete", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transaction = await storage.getTransaction(req.params.id);
      
      if (!transaction) {
        return res.status(404).json({ message: "Transaction not found" });
      }
      
      if (transaction.buyerId !== userId) {
        return res.status(403).json({ message: "Not authorized" });
      }
      
      if (transaction.status !== "validated") {
        return res.status(400).json({ message: "Transaction must be validated by seller first" });
      }
      
      // Release escrowed funds to seller via Stripe Connect transfer
      if (transaction.stripePaymentIntentId) {
        try {
          await stripeService.releaseEscrowFunds(transaction.id);
          console.log(`Escrow funds released for transaction ${transaction.id}`);
        } catch (escrowError: any) {
          console.error("Error releasing escrow funds:", escrowError);
          // Continue with completion even if transfer fails - can be retried
        }
      }
      
      const updated = await storage.completeTransaction(req.params.id);
      await storage.updateListingStatus(transaction.listingId, "sold");
      invalidateListingsCache();
      
      res.json(updated);
    } catch (error) {
      console.error("Error completing transaction:", error);
      res.status(500).json({ message: "Failed to complete transaction" });
    }
  });

  // Document upload for transaction - uses cloud storage
  app.post("/api/transactions/:id/upload-document", isAuthenticated, upload.single("document"), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transaction = await storage.getTransaction(req.params.id);
      
      if (!transaction) {
        return res.status(404).json({ message: "Transaction not found" });
      }
      
      if (transaction.sellerId !== userId) {
        return res.status(403).json({ message: "Only seller can upload documents" });
      }
      
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }
      
      // Upload to cloud storage
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      const objectPath = objectStorageService.normalizeObjectEntityPath(uploadURL);
      
      const response = await fetch(uploadURL, {
        method: 'PUT',
        body: req.file.buffer,
        headers: {
          'Content-Type': req.file.mimetype,
        },
      });
      
      if (!response.ok) {
        throw new Error('Failed to upload document to cloud storage');
      }
      
      // Set ACL policy - transaction documents are private
      await objectStorageService.trySetObjectEntityAclPolicy(objectPath, { owner: userId, visibility: "private" });
      
      // Store the cloud path for download (objectPath already normalized to /objects/...)
      const documentUrl = objectPath;
      const updated = await storage.updateTransactionDocument(req.params.id, documentUrl);
      
      // Get listing details for notification
      const listing = await storage.getListing(transaction.listingId);
      
      // Notify buyer that document has been uploaded
      await storage.createNotification({
        userId: transaction.buyerId,
        type: "transaction_update",
        title: "Document disponible",
        message: `Le vendeur a envoyé les documents pour "${listing?.title || 'votre achat'}". Consultez-les dans les détails de la transaction.`,
        actionUrl: `/transaction/${transaction.id}`,
      });
      
      res.json({ documentUrl, transaction: updated });
    } catch (error) {
      console.error("Error uploading document:", error);
      res.status(500).json({ message: "Failed to upload document" });
    }
  });

  // Download transaction document - supports cloud storage and legacy local
  app.get("/api/transactions/:id/document/:filename", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transaction = await storage.getTransaction(req.params.id);
      
      if (!transaction) {
        return res.status(404).json({ message: "Transaction not found" });
      }
      
      if (transaction.buyerId !== userId && transaction.sellerId !== userId) {
        return res.status(403).json({ message: "Not authorized" });
      }
      
      // Check if transaction has a transferDocumentUrl in cloud storage format
      if (transaction.transferDocumentUrl?.startsWith("/objects/")) {
        try {
          const objectFile = await objectStorageService.getObjectEntityFile(transaction.transferDocumentUrl);
          
          // Verify ACL access at object level
          const canAccess = await objectStorageService.canAccessObjectEntity({
            userId,
            objectFile,
          });
          if (!canAccess) {
            return res.status(403).json({ message: "Access denied to this document" });
          }
          
          if (res.writableEnded) {
            return;
          }
          await objectStorageService.downloadObject(objectFile, res);
          return;
        } catch (cloudError: any) {
          if (cloudError?.name === "ObjectNotFoundError") {
            return res.status(404).json({ message: "Document not found" });
          }
          console.error("Error reading from cloud storage:", cloudError);
          return res.status(500).json({ message: "Error accessing document" });
        }
      }
      
      // Legacy local file fallback
      const filePath = path.join(uploadDir, req.params.filename);
      
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ message: "Document not found" });
      }
      
      res.download(filePath);
    } catch (error) {
      console.error("Error downloading document:", error);
      res.status(500).json({ message: "Failed to download document" });
    }
  });

  // Create dispute
  app.post("/api/transactions/:id/dispute", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transaction = await storage.getTransaction(req.params.id);
      
      if (!transaction) {
        return res.status(404).json({ message: "Transaction not found" });
      }
      
      if (transaction.buyerId !== userId && transaction.sellerId !== userId) {
        return res.status(403).json({ message: "Not authorized" });
      }
      
      if (transaction.status === "completed" || transaction.status === "refunded") {
        return res.status(400).json({ message: "Cannot dispute a completed or refunded transaction" });
      }
      
      const existingDispute = await storage.getDisputeByTransaction(transaction.id);
      if (existingDispute) {
        return res.status(400).json({ message: "A dispute already exists for this transaction" });
      }
      
      const { reason, description } = req.body;
      
      const dispute = await storage.createDispute({
        transactionId: transaction.id,
        initiatorId: userId,
        reason,
        description,
      });
      
      await storage.updateTransactionStatus(req.params.id, "disputed");
      
      res.status(201).json(dispute);
    } catch (error) {
      console.error("Error creating dispute:", error);
      res.status(500).json({ message: "Failed to create dispute" });
    }
  });

  // Get dispute for a transaction
  app.get("/api/transactions/:id/dispute", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transaction = await storage.getTransaction(req.params.id);
      
      if (!transaction) {
        return res.status(404).json({ message: "Transaction not found" });
      }
      
      if (transaction.buyerId !== userId && transaction.sellerId !== userId) {
        return res.status(403).json({ message: "Not authorized" });
      }
      
      const dispute = await storage.getDisputeByTransaction(transaction.id);
      
      if (!dispute) {
        return res.status(404).json({ message: "No dispute found" });
      }
      
      const initiator = await storage.getUser(dispute.initiatorId);
      
      res.json({ ...dispute, initiator });
    } catch (error) {
      console.error("Error fetching dispute:", error);
      res.status(500).json({ message: "Failed to fetch dispute" });
    }
  });

  // ============================================
  // ENHANCED WORKFLOW ENDPOINTS
  // ============================================

  // Seller declares transfer (escrowed -> transfer_declared)
  app.post("/api/transactions/:id/declare-transfer", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transaction = await storage.getTransaction(req.params.id);
      
      if (!transaction) {
        return res.status(404).json({ message: "Transaction non trouvée" });
      }
      
      if (transaction.sellerId !== userId) {
        return res.status(403).json({ 
          message: "Seul le vendeur peut déclarer le transfert" 
        });
      }
      
      // Allow from both escrowed and pending (legacy support)
      if (transaction.status !== "escrowed" && transaction.status !== "pending") {
        return res.status(400).json({ 
          message: `Le statut actuel est "${transaction.status}". Le transfert ne peut être déclaré que depuis le statut "escrowed" ou "pending".`,
          currentStatus: transaction.status
        });
      }
      
      const { notes } = req.body;
      const previousStatus = transaction.status;
      
      const updated = await storage.declareTransfer(req.params.id, notes);
      
      // Add to status history
      await storage.addStatusHistory({
        transactionId: transaction.id,
        fromStatus: previousStatus,
        toStatus: "transfer_declared",
        changedBy: userId,
        notes: `Vendeur a déclaré avoir transféré la réservation${notes ? `: ${notes}` : ''}`,
      });
      
      // Get listing details for notification
      const listing = await storage.getListing(transaction.listingId);
      
      // Notify buyer that transfer has been declared
      await storage.createNotification({
        userId: transaction.buyerId,
        type: "transaction_update",
        title: "Transfert déclaré",
        message: `Le vendeur a déclaré avoir transféré la réservation "${listing?.title || 'votre achat'}". Vérifiez les documents et confirmez la réception.`,
        actionUrl: `/transaction/${transaction.id}`,
      });
      
      res.json({
        success: true,
        message: "Transfert déclaré avec succès",
        transaction: updated,
        nextAction: "L'acheteur doit maintenant confirmer la réception"
      });
    } catch (error) {
      console.error("Error declaring transfer:", error);
      res.status(500).json({ message: "Erreur lors de la déclaration du transfert" });
    }
  });

  // Buyer confirms receipt (transfer_declared -> receipt_confirmed -> completed)
  app.post("/api/transactions/:id/confirm-receipt", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transaction = await storage.getTransaction(req.params.id);
      
      if (!transaction) {
        return res.status(404).json({ message: "Transaction non trouvée" });
      }
      
      if (transaction.buyerId !== userId) {
        return res.status(403).json({ 
          message: "Seul l'acheteur peut confirmer la réception" 
        });
      }
      
      // Allow from transfer_declared or validated (legacy)
      if (transaction.status !== "transfer_declared" && transaction.status !== "validated") {
        return res.status(400).json({ 
          message: `Le statut actuel est "${transaction.status}". La confirmation ne peut être faite que depuis le statut "transfer_declared".`,
          currentStatus: transaction.status
        });
      }
      
      const { rating, comment } = req.body;
      const previousStatus = transaction.status;
      
      // First update to receipt_confirmed
      await storage.confirmReceipt(req.params.id, rating, comment);
      
      // Add to status history
      await storage.addStatusHistory({
        transactionId: transaction.id,
        fromStatus: previousStatus,
        toStatus: "receipt_confirmed",
        changedBy: userId,
        notes: `Acheteur a confirmé la réception de la réservation${rating ? ` (Note: ${rating}/5)` : ''}`,
      });
      
      // Parse and validate seller amount
      const sellerAmount = transaction.sellerAmount ? parseFloat(transaction.sellerAmount) : 0;
      if (isNaN(sellerAmount) || sellerAmount <= 0) {
        return res.status(400).json({ 
          message: "Montant vendeur invalide. Impossible de finaliser la transaction." 
        });
      }
      
      // Credit seller's wallet BEFORE completing transaction (ensures atomicity)
      let walletCredited = false;
      const listing = await storage.getListing(transaction.listingId);
      try {
        await storage.creditWallet(
          transaction.sellerId, 
          sellerAmount, 
          "sale", 
          transaction.id, 
          "transaction",
          `Vente: ${listing?.title || 'Réservation'}`
        );
        walletCredited = true;
        console.log(`Wallet credited for seller ${transaction.sellerId}: ${sellerAmount} EUR`);
      } catch (walletError: any) {
        console.error("Error crediting seller wallet:", walletError);
        return res.status(500).json({ 
          message: "Erreur lors du crédit du portefeuille vendeur. Veuillez réessayer.",
          error: walletError.message
        });
      }
      
      // Capture Stripe payment if exists (for legacy transactions)
      let fundsReleased = false;
      if (transaction.stripePaymentIntentId) {
        try {
          const captureResult = await stripeService.capturePaymentIntent(transaction.stripePaymentIntentId);
          console.log(`Payment captured for transaction ${transaction.id}:`, captureResult.status);
          fundsReleased = true;
        } catch (paymentError: any) {
          console.error("Error capturing Stripe payment:", paymentError);
          // Continue - wallet already credited, Stripe capture is secondary for legacy support
        }
      }
      
      // Complete the transaction
      const completed = await storage.completeTransaction(req.params.id);
      await storage.updateListingStatus(transaction.listingId, "sold");
      invalidateListingsCache();
      
      // Add completion to status history
      await storage.addStatusHistory({
        transactionId: transaction.id,
        fromStatus: "receipt_confirmed",
        toStatus: "completed",
        changedBy: null,
        notes: walletCredited ? "Fonds crédités au portefeuille vendeur" : "Transaction finalisée",
      });
      
      // Notify seller that receipt has been confirmed and funds released
      await storage.createNotification({
        userId: transaction.sellerId,
        type: "transaction_update",
        title: "Vente confirmée !",
        message: `L'acheteur a confirmé la réception de "${listing?.title || 'votre vente'}". ${sellerAmount.toFixed(2)} EUR ont été crédités sur votre portefeuille TROKANDA.`,
        actionUrl: `/wallet`,
      });

      // Send push notification for wallet credit
      const walletPushPayload = getNotificationPayload('wallet_credit', {
        amount: sellerAmount.toFixed(2),
      });
      sendPushNotification(transaction.sellerId, walletPushPayload).catch(console.error);
      
      res.json({
        success: true,
        message: "Réception confirmée avec succès",
        fundsReleased,
        transaction: completed,
      });
    } catch (error) {
      console.error("Error confirming receipt:", error);
      res.status(500).json({ message: "Erreur lors de la confirmation de réception" });
    }
  });

  // Get transaction status history
  app.get("/api/transactions/:id/status-history", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transaction = await storage.getTransaction(req.params.id);
      
      if (!transaction) {
        return res.status(404).json({ message: "Transaction not found" });
      }
      
      if (transaction.buyerId !== userId && transaction.sellerId !== userId) {
        return res.status(403).json({ message: "Not authorized" });
      }
      
      const history = await storage.getTransactionStatusHistory(req.params.id);
      
      // Enrich with user information
      const enrichedHistory = await Promise.all(
        history.map(async (h) => {
          let changedByUser = null;
          if (h.changedBy) {
            changedByUser = await storage.getUser(h.changedBy);
          }
          return {
            ...h,
            changedByUser: changedByUser ? { id: changedByUser.id, name: changedByUser.name } : null,
          };
        })
      );
      
      res.json(enrichedHistory);
    } catch (error) {
      console.error("Error fetching status history:", error);
      res.status(500).json({ message: "Failed to fetch status history" });
    }
  });

  // Check admin status endpoint
  app.get("/api/admin/check", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.json({ isAdmin: false });
      }
      
      const user = await storage.getUser(userId);
      return res.json({ isAdmin: user?.isAdmin || false });
    } catch (error) {
      console.error("Error checking admin status:", error);
      return res.json({ isAdmin: false });
    }
  });

  // ============================================
  // ADMIN DISPUTE MANAGEMENT ENDPOINTS
  // ============================================

  // Admin middleware - check for admin role
  const isAdminMiddleware = async (req: any, res: any, next: any) => {
    if (!req.isAuthenticated || !req.isAuthenticated()) {
      return res.status(401).json({ message: "Non authentifié" });
    }
    
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Utilisateur non identifié" });
      }
      
      const user = await storage.getUser(userId);
      if (!user || !user.isAdmin) {
        return res.status(403).json({ message: "Accès refusé. Droits administrateur requis." });
      }
      
      next();
    } catch (error) {
      console.error("Error checking admin status:", error);
      return res.status(500).json({ message: "Erreur serveur" });
    }
  };

  // List all disputes (ADMIN)
  app.get("/api/admin/disputes", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const { status, page = "1", limit = "20" } = req.query;
      
      const { disputes, total } = await storage.getAllDisputes({
        status: status as any,
        page: parseInt(page as string),
        limit: parseInt(limit as string),
      });

      // Enrich disputes with transaction and user info
      const enrichedDisputes = await Promise.all(
        disputes.map(async (dispute) => {
          const transaction = await storage.getTransaction(dispute.transactionId);
          if (!transaction) return { ...dispute, transaction: null, buyer: null, seller: null, listing: null };
          
          const [buyer, seller, listing] = await Promise.all([
            storage.getUser(transaction.buyerId),
            storage.getUser(transaction.sellerId),
            storage.getListing(transaction.listingId),
          ]);
          
          const hoursOpen = (Date.now() - new Date(dispute.createdAt).getTime()) / (1000 * 60 * 60);
          
          return {
            ...dispute,
            hoursOpen,
            transaction: {
              id: transaction.id,
              amount: transaction.amount,
              status: transaction.status,
            },
            buyer: buyer ? { id: buyer.id, name: buyer.name, email: buyer.email } : null,
            seller: seller ? { id: seller.id, name: seller.name, email: seller.email } : null,
            listing: listing ? { id: listing.id, title: listing.title, destination: listing.destination } : null,
          };
        })
      );

      res.json({
        disputes: enrichedDisputes,
        pagination: {
          page: parseInt(page as string),
          limit: parseInt(limit as string),
          total,
          totalPages: Math.ceil(total / parseInt(limit as string)),
        },
      });
    } catch (error) {
      console.error("Error listing disputes:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Get dispute statistics (ADMIN)
  app.get("/api/admin/disputes/stats", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const { period } = req.query;
      const periodDays = period ? parseInt(period as string) : 30;
      
      const stats = await storage.getDisputeStats(periodDays);
      res.json({
        period: `${periodDays} jours`,
        overview: {
          total_disputes: stats.openDisputes + stats.investigating + stats.resolved,
          open_disputes: stats.openDisputes,
          investigating: stats.investigating,
          resolved: stats.resolved,
          resolved_buyer: stats.resolvedBuyer,
          resolved_seller: stats.resolvedSeller,
          resolved_partial: stats.resolvedPartial,
          avg_resolution_hours: stats.avgResolutionHours ? parseFloat(stats.avgResolutionHours.toFixed(1)) : null,
          dispute_rate_pct: parseFloat(stats.disputeRatePct.toFixed(2)),
          total_refunded: stats.totalRefunded,
        },
        byReason: stats.byReason.map(r => ({
          reason: r.reason,
          count: r.count,
          percentage: parseFloat(r.percentage.toFixed(1)),
        })),
        timeline: stats.timeline,
      });
    } catch (error) {
      console.error("Error fetching dispute stats:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Get dispute details (ADMIN)
  app.get("/api/admin/disputes/:id", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const dispute = await storage.getDispute(req.params.id);
      
      if (!dispute) {
        return res.status(404).json({ message: "Litige non trouvé" });
      }

      const transaction = await storage.getTransaction(dispute.transactionId);
      if (!transaction) {
        return res.status(404).json({ message: "Transaction non trouvée" });
      }

      const [buyer, seller, listing, messages, transactionHistory] = await Promise.all([
        storage.getUser(transaction.buyerId),
        storage.getUser(transaction.sellerId),
        storage.getListing(transaction.listingId),
        storage.getDisputeMessages(dispute.id),
        storage.getTransactionStatusHistory(transaction.id),
      ]);

      const initiator = await storage.getUser(dispute.initiatorId);
      let resolvedByUser = null;
      if (dispute.resolvedBy) {
        resolvedByUser = await storage.getUser(dispute.resolvedBy);
      }

      // Enrich messages with sender info
      const enrichedMessages = await Promise.all(
        messages.map(async (msg) => {
          const sender = await storage.getUser(msg.senderId);
          return {
            ...msg,
            senderName: sender?.name || "Inconnu",
            senderEmail: sender?.email,
          };
        })
      );

      res.json({
        dispute: {
          ...dispute,
          initiatorName: initiator?.name,
          resolvedByName: resolvedByUser?.name,
        },
        transaction: {
          ...transaction,
          stripePaymentIntentId: transaction.stripePaymentIntentId,
        },
        buyer: buyer ? { id: buyer.id, name: buyer.name, email: buyer.email, phone: buyer.phone } : null,
        seller: seller ? { 
          id: seller.id, 
          name: seller.name, 
          email: seller.email, 
          phone: seller.phone,
          stripeAccountId: seller.stripeAccountId,
        } : null,
        listing: listing ? { id: listing.id, title: listing.title, destination: listing.destination, travelDate: listing.travelDate, sellingPrice: listing.sellingPrice } : null,
        messages: enrichedMessages,
        transactionHistory,
      });
    } catch (error) {
      console.error("Error fetching dispute details:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Add message to dispute (ADMIN)
  app.post("/api/admin/disputes/:id/messages", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { message, attachments } = req.body;

      if (!message || message.trim().length === 0) {
        return res.status(400).json({ message: "Message requis" });
      }

      const dispute = await storage.getDispute(req.params.id);
      if (!dispute) {
        return res.status(404).json({ message: "Litige non trouvé" });
      }

      const created = await storage.createDisputeMessage({
        disputeId: req.params.id,
        senderId: userId,
        message: message.trim(),
        attachments: attachments || null,
        isAdminMessage: true,
      });

      // Audit log
      await storage.createAuditLog({
        adminId: userId,
        action: "dispute_message_added",
        targetType: "dispute",
        targetId: req.params.id,
        details: { messageId: created.id, hasAttachments: !!(attachments?.length) },
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      });

      const sender = await storage.getUser(userId);

      res.json({
        success: true,
        message: {
          ...created,
          senderName: sender?.name || "Admin",
          senderEmail: sender?.email,
        },
      });
    } catch (error) {
      console.error("Error adding dispute message:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Update dispute status (ADMIN)
  app.patch("/api/admin/disputes/:id/status", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { status, notes } = req.body;

      const validStatuses = ["open", "investigating", "awaiting_info", "resolved_buyer", "resolved_seller", "resolved_partial", "closed"];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: "Statut invalide" });
      }

      const dispute = await storage.getDispute(req.params.id);
      if (!dispute) {
        return res.status(404).json({ message: "Litige non trouvé" });
      }

      const updated = await storage.updateDisputeStatus(req.params.id, status);

      // Add a note as a message
      await storage.createDisputeMessage({
        disputeId: req.params.id,
        senderId: userId,
        message: notes || `Statut changé à: ${status}`,
        isAdminMessage: true,
      });

      // Audit log
      await storage.createAuditLog({
        adminId: userId,
        action: "dispute_status_updated",
        targetType: "dispute",
        targetId: req.params.id,
        details: { previousStatus: dispute.status, newStatus: status, notes },
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      });

      res.json({
        success: true,
        dispute: updated,
      });
    } catch (error) {
      console.error("Error updating dispute status:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Resolve dispute with refund (ADMIN)
  app.post("/api/admin/disputes/:id/resolve", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { resolution, refundType, refundAmount, resolutionNotes } = req.body;

      if (!resolution || !refundType) {
        return res.status(400).json({ message: "Résolution et type de remboursement requis" });
      }

      const validResolutions = ["resolved_buyer", "resolved_seller", "resolved_partial"];
      if (!validResolutions.includes(resolution)) {
        return res.status(400).json({ message: "Résolution invalide" });
      }

      const validRefundTypes = ["full", "partial", "seller_fee", "none"];
      if (!validRefundTypes.includes(refundType)) {
        return res.status(400).json({ message: "Type de remboursement invalide" });
      }

      // Validate partial refund amount
      if (refundType === "partial") {
        const amount = parseFloat(refundAmount);
        if (isNaN(amount) || amount <= 0) {
          return res.status(400).json({ message: "Montant de remboursement partiel invalide" });
        }
      }

      const dispute = await storage.getDispute(req.params.id);
      if (!dispute) {
        return res.status(404).json({ message: "Litige non trouvé" });
      }

      const closedStatuses = ["resolved_buyer", "resolved_seller", "resolved_partial", "closed"];
      if (closedStatuses.includes(dispute.status)) {
        return res.status(400).json({ message: "Ce litige est déjà résolu" });
      }

      const transaction = await storage.getTransaction(dispute.transactionId);
      if (!transaction) {
        return res.status(404).json({ message: "Transaction non trouvée" });
      }

      let stripeRefundId: string | undefined;
      let actualRefundAmount: string | undefined;

      // Process refund if needed
      if (refundType !== "none" && transaction.stripePaymentIntentId) {
        try {
          const totalAmount = parseFloat(transaction.amount);
          
          let refundAmountCents: number;
          if (refundType === "full") {
            refundAmountCents = Math.round(totalAmount * 100);
            actualRefundAmount = totalAmount.toFixed(2);
          } else if (refundType === "partial") {
            refundAmountCents = Math.round(parseFloat(refundAmount) * 100);
            actualRefundAmount = parseFloat(refundAmount).toFixed(2);
          } else if (refundType === "seller_fee") {
            // Refund platform fees only (25% = 20% platform + 5% seller)
            const platformFees = parseFloat(transaction.platformFee) + parseFloat(transaction.sellerFee);
            refundAmountCents = Math.round(platformFees * 100);
            actualRefundAmount = platformFees.toFixed(2);
          } else {
            refundAmountCents = 0;
          }

          if (refundAmountCents > 0) {
            const refund = await stripeService.createRefund(
              transaction.stripePaymentIntentId,
              refundAmountCents,
              `Résolution litige #${dispute.id}`
            );
            stripeRefundId = refund.id;
          }
        } catch (refundError: any) {
          console.error("Error processing refund:", refundError);
          return res.status(500).json({ 
            message: "Erreur lors du remboursement",
            error: refundError.message 
          });
        }
      }

      // Update dispute
      const updated = await storage.resolveDispute(
        req.params.id,
        resolution,
        userId,
        refundType,
        actualRefundAmount,
        stripeRefundId,
        resolutionNotes
      );

      // Update transaction status
      if (resolution === "resolved_buyer") {
        await storage.updateTransactionStatus(transaction.id, "refunded");
      } else if (resolution === "resolved_seller") {
        await storage.updateTransactionStatus(transaction.id, "completed");
      }

      // Add status history
      await storage.addStatusHistory({
        transactionId: transaction.id,
        fromStatus: transaction.status,
        toStatus: resolution === "resolved_buyer" ? "refunded" : "completed",
        changedBy: userId,
        notes: `Litige résolu: ${resolution}. ${resolutionNotes || ''}`,
      });

      // Add resolution message
      await storage.createDisputeMessage({
        disputeId: req.params.id,
        senderId: userId,
        message: `Litige résolu: ${resolution}. ${refundType !== "none" ? `Remboursement: ${actualRefundAmount}€` : "Aucun remboursement."}${resolutionNotes ? ` Notes: ${resolutionNotes}` : ""}`,
        isAdminMessage: true,
      });

      // Audit log
      await storage.createAuditLog({
        adminId: userId,
        action: "dispute_resolved",
        targetType: "dispute",
        targetId: req.params.id,
        details: { 
          resolution, 
          refundType, 
          refundAmount: actualRefundAmount,
          stripeRefundId,
          transactionId: transaction.id,
          resolutionNotes,
        },
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      });

      res.json({
        success: true,
        dispute: updated,
        refundId: stripeRefundId,
        refundAmount: actualRefundAmount,
      });
    } catch (error) {
      console.error("Error resolving dispute:", error);
      res.status(500).json({ message: "Erreur lors de la résolution" });
    }
  });

  // ==========================================
  // LISTING DOCUMENTS ROUTES
  // ==========================================

  // Get documents for a listing
  app.get("/api/listings/:id/documents", isAuthenticated, async (req: any, res) => {
    try {
      const listing = await storage.getListing(req.params.id);
      if (!listing) {
        return res.status(404).json({ message: "Annonce non trouvée" });
      }

      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      const isAdmin = user?.isAdmin === true;
      
      // Check access: owner, buyer with transaction, or admin
      const transactions = await storage.getTransactionsByListing(req.params.id);
      const isBuyer = transactions.some(t => t.buyerId === userId);
      const isOwner = listing.sellerId === userId;
      
      if (!isOwner && !isBuyer && !isAdmin) {
        return res.status(403).json({ message: "Accès non autorisé" });
      }

      const documents = await storage.getListingDocuments(req.params.id);
      res.json({ documents });
    } catch (error) {
      console.error("Error fetching documents:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Download a document
  app.get("/api/documents/:id/download", isAuthenticated, async (req: any, res) => {
    try {
      const document = await storage.getListingDocument(req.params.id);
      if (!document) {
        return res.status(404).json({ message: "Document non trouvé" });
      }

      const listing = await storage.getListing(document.listingId);
      if (!listing) {
        return res.status(404).json({ message: "Annonce non trouvée" });
      }

      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      const isAdmin = user?.isAdmin === true;
      
      // Check access: owner, buyer with transaction, or admin
      const transactions = await storage.getTransactionsByListing(document.listingId);
      const isBuyer = transactions.some(t => t.buyerId === userId);
      const isOwner = listing.sellerId === userId;
      
      if (!isOwner && !isBuyer && !isAdmin) {
        return res.status(403).json({ message: "Accès non autorisé" });
      }

      // Check if document is stored in cloud storage or locally
      if (document.filePath.startsWith("/objects/")) {
        // Cloud storage - use object storage service to get the file
        try {
          const objectFile = await objectStorageService.getObjectEntityFile(document.filePath);
          
          // Verify ACL access at object level
          const canAccess = await objectStorageService.canAccessObjectEntity({
            userId,
            objectFile,
          });
          if (!canAccess) {
            return res.status(403).json({ message: "Accès refusé à ce document" });
          }
          
          if (res.writableEnded) {
            return;
          }
          res.setHeader("Content-Disposition", `attachment; filename="${document.originalName}"`);
          await objectStorageService.downloadObject(objectFile, res);
          return;
        } catch (cloudError: any) {
          if (cloudError?.name === "ObjectNotFoundError") {
            return res.status(404).json({ message: "Document non trouvé" });
          }
          console.error("Error reading from cloud storage:", cloudError);
          return res.status(500).json({ message: "Erreur d'accès au document" });
        }
      } else {
        // Legacy local storage - security: prevent path traversal
        const safePath = path.resolve(document.filePath);
        if (!safePath.startsWith(path.resolve(uploadDir))) {
          return res.status(403).json({ message: "Accès non autorisé" });
        }

        res.setHeader("Content-Disposition", `attachment; filename="${document.originalName}"`);
        res.setHeader("Content-Type", document.mimeType || "application/octet-stream");
        res.sendFile(safePath);
      }
    } catch (error) {
      console.error("Error downloading document:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Upload document for a listing - uses cloud storage
  app.post("/api/listings/:id/documents", isAuthenticated, upload.single("document"), async (req: any, res) => {
    try {
      const listing = await storage.getListing(req.params.id);
      if (!listing) {
        return res.status(404).json({ message: "Annonce non trouvée" });
      }

      const userId = req.user.claims.sub;
      if (listing.sellerId !== userId) {
        return res.status(403).json({ message: "Non autorisé" });
      }

      if (!req.file) {
        return res.status(400).json({ message: "Aucun fichier uploadé" });
      }

      // Upload to cloud storage
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      const objectPath = objectStorageService.normalizeObjectEntityPath(uploadURL);
      
      const response = await fetch(uploadURL, {
        method: 'PUT',
        body: req.file.buffer,
        headers: {
          'Content-Type': req.file.mimetype,
        },
      });
      
      if (!response.ok) {
        throw new Error('Failed to upload document to cloud storage');
      }
      
      // Set ACL policy - documents are private by default, accessible via our API
      await objectStorageService.trySetObjectEntityAclPolicy(objectPath, { owner: userId, visibility: "private" });
      
      // Generate cloud storage path for download (objectPath already normalized to /objects/...)
      const cloudFilePath = objectPath;

      const document = await storage.createListingDocument({
        listingId: req.params.id,
        documentType: req.body.document_type || "reservation_confirmation",
        filename: path.basename(objectPath),
        originalName: req.file.originalname,
        filePath: cloudFilePath,
        fileSize: req.file.size.toString(),
        mimeType: req.file.mimetype,
        description: req.body.description,
        uploadedBy: userId,
      });

      res.json({
        success: true,
        document,
        message: "Document uploadé avec succès",
      });
    } catch (error) {
      console.error("Error uploading document:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Delete document
  app.delete("/api/documents/:id", isAuthenticated, async (req: any, res) => {
    try {
      const document = await storage.getListingDocument(req.params.id);
      if (!document) {
        return res.status(404).json({ message: "Document non trouvé" });
      }

      const userId = req.user.claims.sub;
      if (document.uploadedBy !== userId) {
        return res.status(403).json({ message: "Non autorisé" });
      }

      await storage.deleteListingDocument(req.params.id);
      res.json({ success: true, message: "Document supprimé" });
    } catch (error) {
      console.error("Error deleting document:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Admin: Get pending documents
  app.get("/api/admin/documents/pending", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const { limit = 50, offset = 0 } = req.query;
      const { documents, total } = await storage.getPendingDocuments(
        parseInt(limit as string),
        parseInt(offset as string)
      );

      // Enrich with listing and user data
      const enrichedDocs = await Promise.all(
        documents.map(async (doc) => {
          const listing = await storage.getListing(doc.listingId);
          const uploader = await storage.getUser(doc.uploadedBy);
          return {
            ...doc,
            listing: listing ? { id: listing.id, title: listing.title, destination: listing.destination } : null,
            uploader: uploader ? { id: uploader.id, name: uploader.name, email: uploader.email } : null,
          };
        })
      );

      res.json({ documents: enrichedDocs, total });
    } catch (error) {
      console.error("Error fetching pending documents:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Admin: Verify document
  app.patch("/api/admin/documents/:id/verify", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const { status, notes } = req.body;
      const userId = req.user.claims.sub;

      if (!["verified", "rejected"].includes(status)) {
        return res.status(400).json({ message: "Statut invalide" });
      }

      const document = await storage.getListingDocument(req.params.id);
      if (!document) {
        return res.status(404).json({ message: "Document non trouvé" });
      }

      const updated = await storage.verifyListingDocument(
        req.params.id,
        status,
        userId,
        notes
      );

      // Notify the uploader
      await storage.createNotification({
        userId: document.uploadedBy,
        type: status === "verified" ? "document_verified" : "document_rejected",
        title: status === "verified" ? "Document vérifié" : "Document rejeté",
        message: status === "verified" 
          ? "Votre document a été vérifié avec succès"
          : `Votre document a été rejeté. ${notes || ""}`,
        actionUrl: `/listing/${document.listingId}`,
      });

      // Audit log
      await storage.createAuditLog({
        adminId: userId,
        action: "document_verified",
        targetType: "document",
        targetId: req.params.id,
        details: { status, notes, listingId: document.listingId },
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      });

      res.json({ success: true, document: updated });
    } catch (error) {
      console.error("Error verifying document:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // ==========================================
  // ADMIN LISTING MODERATION ROUTES
  // ==========================================

  // Admin: Get dashboard statistics
  app.get("/api/admin/stats", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const stats = await storage.getAdminStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching admin stats:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Admin: Get pending listings for moderation
  app.get("/api/admin/listings/pending", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const { limit = "20", offset = "0" } = req.query;
      const { listings: pendingListings, total } = await storage.getPendingListings(
        parseInt(limit as string),
        parseInt(offset as string)
      );

      const enrichedListings = await Promise.all(
        pendingListings.map(async (listing) => {
          const seller = await storage.getUser(listing.sellerId);
          const documents = await storage.getListingDocuments(listing.id);
          return {
            ...listing,
            seller: seller ? { id: seller.id, name: seller.name, email: seller.email } : null,
            documentsCount: documents.length,
          };
        })
      );

      res.json({
        listings: enrichedListings,
        pagination: {
          total,
          limit: parseInt(limit as string),
          offset: parseInt(offset as string),
        },
      });
    } catch (error) {
      console.error("Error fetching pending listings:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Admin: Get archived listings
  app.get("/api/admin/archives", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const archivedListings = await storage.getArchivedListings();

      const enrichedListings = await Promise.all(
        archivedListings.map(async (listing) => {
          const seller = await storage.getUser(listing.sellerId);
          return {
            ...listing,
            seller: seller ? { id: seller.id, name: seller.name, email: seller.email } : null,
          };
        })
      );

      res.json(enrichedListings);
    } catch (error) {
      console.error("Error fetching archived listings:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Admin: Approve a listing
  app.post("/api/admin/listings/:id/approve", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const listing = await storage.getListing(req.params.id);
      
      if (!listing) {
        return res.status(404).json({ message: "Annonce non trouvée" });
      }

      const updated = await storage.moderateListing(req.params.id, "approved", userId);
      invalidateListingsCache();

      await storage.createNotification({
        userId: listing.sellerId,
        type: "transaction_update",
        title: "Annonce approuvée",
        message: `Votre annonce "${listing.title}" a été approuvée et est maintenant visible.`,
        actionUrl: `/listing/${listing.id}`,
      });

      await storage.createAdminAuditLog({
        adminId: userId,
        action: "listing_approved",
        targetType: "listing",
        targetId: req.params.id,
        details: { listingTitle: listing.title },
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      });

      res.json({ success: true, listing: updated });
    } catch (error) {
      console.error("Error approving listing:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Admin: Reject a listing
  app.post("/api/admin/listings/:id/reject", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { reason } = req.body;

      if (!reason) {
        return res.status(400).json({ message: "Une raison de rejet est requise" });
      }

      const listing = await storage.getListing(req.params.id);
      
      if (!listing) {
        return res.status(404).json({ message: "Annonce non trouvée" });
      }

      const updated = await storage.moderateListing(req.params.id, "rejected", userId, reason);
      invalidateListingsCache();

      await storage.createNotification({
        userId: listing.sellerId,
        type: "transaction_update",
        title: "Annonce rejetée",
        message: `Votre annonce "${listing.title}" a été rejetée. Raison: ${reason}`,
        actionUrl: `/listing/${listing.id}`,
      });

      await storage.createAdminAuditLog({
        adminId: userId,
        action: "listing_rejected",
        targetType: "listing",
        targetId: req.params.id,
        details: { listingTitle: listing.title, reason },
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      });

      res.json({ success: true, listing: updated });
    } catch (error) {
      console.error("Error rejecting listing:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Admin: Archive a listing (delete/remove from marketplace)
  app.post("/api/admin/listings/:id/archive", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { reason } = req.body;

      const listing = await storage.getListing(req.params.id);
      
      if (!listing) {
        return res.status(404).json({ message: "Annonce non trouvée" });
      }

      // Update listing status to archived
      await storage.updateListingStatus(req.params.id, "archived");
      invalidateListingsCache();

      // Notify the seller
      await storage.createNotification({
        userId: listing.sellerId,
        type: "transaction_update",
        title: "Annonce archivée",
        message: reason 
          ? `Votre annonce "${listing.title}" a été archivée par un administrateur. Raison: ${reason}`
          : `Votre annonce "${listing.title}" a été archivée par un administrateur.`,
        actionUrl: `/dashboard?tab=archived`,
      });

      await storage.createAdminAuditLog({
        adminId: userId,
        action: "listing_archived",
        targetType: "listing",
        targetId: req.params.id,
        details: { listingTitle: listing.title, reason: reason || "Aucune raison fournie" },
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      });

      res.json({ success: true, message: "Annonce archivée avec succès" });
    } catch (error) {
      console.error("Error archiving listing:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Admin: Get archived listings
  app.get("/api/admin/listings/archived", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const archivedListings = await storage.getArchivedListings();
      
      const listingsWithSeller = await Promise.all(
        archivedListings.map(async (listing) => {
          const seller = await storage.getUser(listing.sellerId);
          return {
            ...listing,
            seller: seller ? { id: seller.id, name: seller.name, email: seller.email } : null,
          };
        })
      );

      res.json({
        listings: listingsWithSeller,
        pagination: { total: listingsWithSeller.length },
      });
    } catch (error) {
      console.error("Error fetching archived listings:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Admin: Get all listings (for management)
  app.get("/api/admin/listings/all", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const { search, status, type, page = "1", limit = "50" } = req.query;
      
      const allListings = await db.select().from(listings).orderBy(desc(listings.createdAt));
      
      let filteredListings = allListings;
      
      if (search) {
        const searchLower = (search as string).toLowerCase();
        filteredListings = filteredListings.filter(l => 
          l.title.toLowerCase().includes(searchLower) || 
          l.destination.toLowerCase().includes(searchLower)
        );
      }
      
      if (status && status !== "all") {
        filteredListings = filteredListings.filter(l => l.status === status);
      }
      
      if (type && type !== "all") {
        filteredListings = filteredListings.filter(l => l.type === type);
      }
      
      const pageNum = parseInt(page as string);
      const limitNum = parseInt(limit as string);
      const offset = (pageNum - 1) * limitNum;
      const paginatedListings = filteredListings.slice(offset, offset + limitNum);
      
      const listingsWithSeller = await Promise.all(
        paginatedListings.map(async (listing) => {
          const seller = await storage.getUser(listing.sellerId);
          return {
            ...listing,
            seller: seller ? { id: seller.id, name: seller.name, email: seller.email } : null,
          };
        })
      );

      res.json({
        listings: listingsWithSeller,
        pagination: { 
          total: filteredListings.length,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(filteredListings.length / limitNum)
        },
      });
    } catch (error) {
      console.error("Error fetching all listings:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Admin: Delete a listing
  app.delete("/api/admin/listings/:id", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const adminId = req.user.claims.sub;
      const listingId = req.params.id;
      const { reason } = req.body;

      const listing = await storage.getListing(listingId);
      if (!listing) {
        return res.status(404).json({ message: "Annonce non trouvée" });
      }

      // Check if there are active transactions
      const activeTransactions = await storage.getTransactionsByListing(listingId);
      const hasActiveTransaction = activeTransactions.some(t => 
        !["completed", "cancelled", "refunded"].includes(t.status)
      );
      
      if (hasActiveTransaction) {
        return res.status(400).json({ 
          message: "Impossible de supprimer cette annonce car elle a des transactions en cours" 
        });
      }

      // Delete related data first
      await db.delete(listingDocuments).where(eq(listingDocuments.listingId, listingId));
      await db.delete(favorites).where(eq(favorites.listingId, listingId));
      
      // Delete the listing
      await storage.deleteListing(listingId);
      invalidateListingsCache();

      // Notify the seller
      await storage.createNotification({
        userId: listing.sellerId,
        type: "document_rejected",
        title: "Annonce supprimée",
        message: reason 
          ? `Votre annonce "${listing.title}" a été supprimée par un administrateur. Raison: ${reason}`
          : `Votre annonce "${listing.title}" a été supprimée par un administrateur.`,
        actionUrl: `/dashboard`,
      });

      await storage.createAdminAuditLog({
        adminId,
        action: "listing_deleted",
        targetType: "listing",
        targetId: listingId,
        details: { 
          listingTitle: listing.title, 
          listingType: listing.type,
          sellerId: listing.sellerId,
          reason: reason || "Aucune raison fournie" 
        },
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      });

      res.json({ success: true, message: "Annonce supprimée avec succès" });
    } catch (error) {
      console.error("Error deleting listing:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Admin: Get all users
  app.get("/api/admin/users", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const { search, isBanned, page = "1", limit = "20" } = req.query;
      
      const { users: userList, total } = await storage.getAllUsers({
        search: search as string,
        isBanned: isBanned === "true" ? true : isBanned === "false" ? false : undefined,
        page: parseInt(page as string),
        limit: parseInt(limit as string),
      });

      const safeUsers = userList.map(u => ({
        id: u.id,
        email: u.email,
        name: u.name,
        avatarUrl: u.avatarUrl,
        country: u.country,
        isBanned: u.isBanned,
        bannedAt: u.bannedAt,
        banReason: u.banReason,
        role: u.role,
        isAdmin: u.isAdmin,
        isProfessionalSeller: u.isProfessionalSeller,
        stripeAccountComplete: u.stripeAccountComplete,
        createdAt: u.createdAt,
      }));

      res.json({
        users: safeUsers,
        pagination: {
          page: parseInt(page as string),
          limit: parseInt(limit as string),
          total,
          totalPages: Math.ceil(total / parseInt(limit as string)),
        },
      });
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Admin: Ban a user
  app.post("/api/admin/users/:id/ban", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const adminId = req.user.claims.sub;
      const { reason } = req.body;

      if (!reason) {
        return res.status(400).json({ message: "Une raison de bannissement est requise" });
      }

      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ message: "Utilisateur non trouvé" });
      }

      if (user.isAdmin) {
        return res.status(403).json({ message: "Impossible de bannir un administrateur" });
      }

      const updated = await storage.banUser(req.params.id, adminId, reason);

      await storage.createAdminAuditLog({
        adminId,
        action: "user_banned",
        targetType: "user",
        targetId: req.params.id,
        details: { userName: user.name, userEmail: user.email, reason },
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      });

      res.json({ success: true, user: updated });
    } catch (error) {
      console.error("Error banning user:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Admin: Unban a user
  app.post("/api/admin/users/:id/unban", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const adminId = req.user.claims.sub;

      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ message: "Utilisateur non trouvé" });
      }

      const updated = await storage.unbanUser(req.params.id);

      await storage.createAdminAuditLog({
        adminId,
        action: "user_unbanned",
        targetType: "user",
        targetId: req.params.id,
        details: { userName: user.name, userEmail: user.email },
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      });

      res.json({ success: true, user: updated });
    } catch (error) {
      console.error("Error unbanning user:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Admin: Get audit logs
  app.get("/api/admin/logs", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const { limit = "50", offset = "0" } = req.query;
      
      const { logs, total } = await storage.getAdminAuditLogs(
        parseInt(limit as string),
        parseInt(offset as string)
      );

      const enrichedLogs = await Promise.all(
        logs.map(async (log) => {
          const admin = await storage.getUser(log.adminId);
          return {
            ...log,
            admin: admin ? { id: admin.id, name: admin.name, email: admin.email } : null,
          };
        })
      );

      res.json({
        logs: enrichedLogs,
        pagination: {
          total,
          limit: parseInt(limit as string),
          offset: parseInt(offset as string),
        },
      });
    } catch (error) {
      console.error("Error fetching audit logs:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // ==========================================
  // ADMIN WALLET MANAGEMENT ROUTES
  // ==========================================

  // Admin: Get wallet statistics
  app.get("/api/admin/wallet-stats", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const stats = await storage.getWalletStats();
      res.json(stats);
    } catch (error: any) {
      if (error?.code === '42P01') {
        res.json({
          totalAvailable: 0,
          totalPending: 0,
          totalLocked: 0,
          totalCashback: 0,
          pendingWithdrawals: 0,
          pendingWithdrawalsAmount: 0,
          completedWithdrawalsThisMonth: 0,
        });
      } else {
        console.error("Error fetching wallet stats:", error);
        res.status(500).json({ message: "Erreur serveur" });
      }
    }
  });

  // Admin: Get all wallets
  app.get("/api/admin/wallets", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const { search, minBalance, page = "1", limit = "20" } = req.query;
      
      const result = await storage.getAllWallets({
        search: search as string | undefined,
        minBalance: minBalance ? parseFloat(minBalance as string) : undefined,
        page: parseInt(page as string),
        limit: parseInt(limit as string),
      });

      res.json({
        wallets: result.wallets,
        pagination: {
          total: result.total,
          page: parseInt(page as string),
          limit: parseInt(limit as string),
        },
      });
    } catch (error: any) {
      if (error?.code === '42P01') {
        res.json({ wallets: [], pagination: { total: 0, page: 1, limit: 20 } });
      } else {
        console.error("Error fetching wallets:", error);
        res.status(500).json({ message: "Erreur serveur" });
      }
    }
  });

  // Admin: Get single wallet details
  app.get("/api/admin/wallets/:id", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const wallet = await storage.getWalletById(req.params.id);
      if (!wallet) {
        return res.status(404).json({ message: "Portefeuille non trouvé" });
      }
      
      const transactions = await storage.getWalletTransactions(wallet.id, 50, 0);
      
      res.json({
        wallet,
        transactions: transactions.transactions,
      });
    } catch (error) {
      console.error("Error fetching wallet:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Admin: Adjust wallet balance
  app.post("/api/admin/wallets/:id/adjust", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const adminId = req.user.claims.sub;
      const { amount, type, reason } = req.body;

      if (!amount || !type || !reason) {
        return res.status(400).json({ message: "Montant, type et raison requis" });
      }

      if (type !== "credit" && type !== "debit") {
        return res.status(400).json({ message: "Type doit être 'credit' ou 'debit'" });
      }

      const parsedAmount = parseFloat(amount);
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        return res.status(400).json({ message: "Montant invalide" });
      }

      const transaction = await storage.adminAdjustWallet(
        req.params.id,
        parsedAmount,
        type,
        reason,
        adminId
      );

      res.json({ success: true, transaction });
    } catch (error: any) {
      console.error("Error adjusting wallet:", error);
      res.status(500).json({ message: error.message || "Erreur serveur" });
    }
  });

  // Admin: Get all withdrawal requests
  app.get("/api/admin/withdrawals", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const { status, page = "1", limit = "20" } = req.query;
      
      const result = await storage.getAllWithdrawalRequests({
        status: status as any,
        page: parseInt(page as string),
        limit: parseInt(limit as string),
      });

      res.json({
        withdrawals: result.withdrawals,
        pagination: {
          total: result.total,
          page: parseInt(page as string),
          limit: parseInt(limit as string),
        },
      });
    } catch (error: any) {
      if (error?.code === '42P01') {
        res.json({ withdrawals: [], pagination: { total: 0, page: 1, limit: 20 } });
      } else {
        console.error("Error fetching withdrawals:", error);
        res.status(500).json({ message: "Erreur serveur" });
      }
    }
  });

  // Admin: Process withdrawal (approve/reject)
  app.post("/api/admin/withdrawals/:id/process", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const adminId = req.user.claims.sub;
      const { status, notes } = req.body;

      if (!status || !["completed", "failed", "cancelled"].includes(status)) {
        return res.status(400).json({ message: "Statut invalide" });
      }

      const withdrawal = await storage.getWithdrawalRequest(req.params.id);
      if (!withdrawal) {
        return res.status(404).json({ message: "Demande de retrait non trouvée" });
      }

      if (withdrawal.status !== "pending" && withdrawal.status !== "processing") {
        return res.status(400).json({ message: "Cette demande a déjà été traitée" });
      }

      const updated = await storage.processWithdrawal(req.params.id, status, adminId, notes);

      // Send push notification for withdrawal result
      if (withdrawal.userId) {
        const pushPayload = getNotificationPayload('withdrawal_processed', {
          status,
          amount: withdrawal.amount,
        });
        sendPushNotification(withdrawal.userId, pushPayload).catch(console.error);
      }

      res.json({ success: true, withdrawal: updated });
    } catch (error) {
      console.error("Error processing withdrawal:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // ==========================================
  // REVIEWS ROUTES
  // ==========================================

  // Check if user can review a transaction
  app.get("/api/transactions/:id/can-review", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const result = await storage.canUserReview(req.params.id, userId);
      res.json(result);
    } catch (error) {
      console.error("Error checking review eligibility:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Create a review
  app.post("/api/reviews", isAuthenticated, async (req: any, res) => {
    try {
      const { transactionId, rating, comment } = req.body;
      const userId = req.user.claims.sub;

      if (!transactionId || !rating) {
        return res.status(400).json({ message: "Transaction ID et note requis" });
      }

      const ratingNum = parseInt(rating);
      if (ratingNum < 1 || ratingNum > 5) {
        return res.status(400).json({ message: "Note invalide (1-5)" });
      }

      // Check eligibility
      const { canReview, reason } = await storage.canUserReview(transactionId, userId);
      if (!canReview) {
        return res.status(400).json({ message: reason });
      }

      const transaction = await storage.getTransaction(transactionId);
      if (!transaction) {
        return res.status(404).json({ message: "Transaction non trouvée" });
      }

      // Determine reviewee (the other party)
      const revieweeId = transaction.buyerId === userId ? transaction.sellerId : transaction.buyerId;

      const review = await storage.createReview({
        transactionId,
        reviewerId: userId,
        revieweeId,
        rating: rating.toString(),
        comment,
      });

      // Notify the reviewee
      await storage.createNotification({
        userId: revieweeId,
        type: "new_review",
        title: "Nouvel avis reçu",
        message: `Vous avez reçu un avis ${rating}/5`,
        actionUrl: `/profile/reviews`,
      });

      // Send push notification for review
      const pushPayload = getNotificationPayload('review_received', {
        rating,
        reviewId: review.id,
      });
      sendPushNotification(revieweeId, pushPayload).catch(console.error);

      res.json({ success: true, review });
    } catch (error) {
      console.error("Error creating review:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Get reviews for a user
  app.get("/api/users/:id/reviews", async (req, res) => {
    try {
      const { limit = 20, offset = 0 } = req.query;
      const result = await storage.getUserReviews(
        req.params.id,
        parseInt(limit as string),
        parseInt(offset as string)
      );

      // Enrich reviews with reviewer info
      const enrichedReviews = await Promise.all(
        result.reviews.map(async (review) => {
          const reviewer = await storage.getUser(review.reviewerId);
          const transaction = await storage.getTransaction(review.transactionId);
          const listing = transaction ? await storage.getListing(transaction.listingId) : null;
          return {
            ...review,
            reviewer: reviewer ? { id: reviewer.id, name: reviewer.name, avatarUrl: reviewer.avatarUrl } : null,
            listing: listing ? { id: listing.id, title: listing.title, destination: listing.destination } : null,
          };
        })
      );

      res.json({
        reviews: enrichedReviews,
        total: result.total,
        stats: result.stats,
      });
    } catch (error) {
      console.error("Error fetching user reviews:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Get all platform reviews (for Trustpilot-style display)
  app.get("/api/platform-reviews", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const offset = parseInt(req.query.offset as string) || 0;
      const result = await storage.getAllPlatformReviews(limit, offset);

      // Enrich reviews with reviewer and reviewee info
      const enrichedReviews = await Promise.all(
        result.reviews.map(async (review) => {
          const reviewer = await storage.getUser(review.reviewerId);
          const reviewee = await storage.getUser(review.revieweeId);
          const transaction = await storage.getTransaction(review.transactionId);
          const listing = transaction ? await storage.getListing(transaction.listingId) : null;
          return {
            ...review,
            reviewer: reviewer ? { id: reviewer.id, name: reviewer.name, avatarUrl: reviewer.avatarUrl } : null,
            reviewee: reviewee ? { id: reviewee.id, name: reviewee.name, avatarUrl: reviewee.avatarUrl } : null,
            listing: listing ? { id: listing.id, title: listing.title, destination: listing.destination, type: listing.type } : null,
          };
        })
      );

      res.json({
        reviews: enrichedReviews,
        total: result.total,
        stats: result.stats,
      });
    } catch (error) {
      console.error("Error fetching platform reviews:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Reply to a review
  app.post("/api/reviews/:id/reply", isAuthenticated, async (req: any, res) => {
    try {
      const { reply } = req.body;
      const userId = req.user.claims.sub;

      if (!reply || reply.trim().length === 0) {
        return res.status(400).json({ message: "Réponse vide" });
      }

      if (reply.length > 500) {
        return res.status(400).json({ message: "Réponse trop longue (maximum 500 caractères)" });
      }

      const review = await storage.getReview(req.params.id);
      if (!review) {
        return res.status(404).json({ message: "Avis non trouvé" });
      }

      if (review.revieweeId !== userId) {
        return res.status(403).json({ message: "Seul l'utilisateur évalué peut répondre" });
      }

      if (review.reply) {
        return res.status(400).json({ message: "Réponse déjà envoyée" });
      }

      const updated = await storage.replyToReview(req.params.id, reply.trim());
      res.json({ success: true, review: updated });
    } catch (error) {
      console.error("Error replying to review:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Report a review
  app.post("/api/reviews/:id/report", isAuthenticated, async (req: any, res) => {
    try {
      const { reason, details } = req.body;
      const userId = req.user.claims.sub;

      if (!reason) {
        return res.status(400).json({ message: "Raison requise" });
      }

      const review = await storage.getReview(req.params.id);
      if (!review) {
        return res.status(404).json({ message: "Avis non trouvé" });
      }

      const report = await storage.createReviewReport({
        reviewId: req.params.id,
        reportedBy: userId,
        reason,
        details,
      });

      res.json({
        success: true,
        message: "Avis signalé, notre équipe va l'examiner",
      });
    } catch (error) {
      console.error("Error reporting review:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // ==========================================
  // NOTIFICATIONS ROUTES
  // ==========================================

  // Get user notifications
  app.get("/api/notifications", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { limit = 50 } = req.query;
      const notificationsList = await storage.getUserNotifications(userId, parseInt(limit as string));
      const unreadCount = await storage.getUnreadNotificationCount(userId);
      res.json({ notifications: notificationsList, unreadCount });
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Mark notification as read
  app.post("/api/notifications/:id/read", isAuthenticated, async (req: any, res) => {
    try {
      await storage.markNotificationAsRead(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Get unread notification count
  app.get("/api/notifications/unread-count", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const count = await storage.getUnreadNotificationCount(userId);
      res.json({ unreadCount: count });
    } catch (error) {
      console.error("Error fetching unread count:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // ==========================================
  // ENHANCED MESSAGING ROUTES
  // ==========================================

  // Get conversations with unread counts
  app.get("/api/conversations/enhanced", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversations = await storage.getConversationsWithUnread(userId);
      res.json({ conversations });
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Get unread message count
  app.get("/api/messages/unread-count", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const count = await storage.getUnreadMessageCount(userId);
      res.json({ unreadCount: count });
    } catch (error) {
      console.error("Error fetching unread message count:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // ==========================================
  // USER PROFILE MANAGEMENT ROUTES
  // ==========================================

  // Get current user profile
  app.get("/api/user/profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "Utilisateur non trouvé" });
      }

      const { encryptBankDetails, maskIban, decryptBankDetails } = await import("./lib/encryption");
      
      let maskedBankDetails = null;
      if (user.bankDetailsEncrypted) {
        try {
          const decrypted = decryptBankDetails(user.bankDetailsEncrypted);
          maskedBankDetails = {
            iban: maskIban(decrypted.iban),
            bic: decrypted.bic ? "****" : undefined,
            accountHolder: user.bankAccountHolder,
            bankCountry: user.bankCountry,
            verified: user.bankVerified,
          };
        } catch (e) {
          console.error("Error decrypting bank details:", e);
        }
      }

      res.json({
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
        phone: user.phone,
        address: user.address,
        postalCode: user.postalCode,
        city: user.city,
        country: user.country,
        isProfessionalSeller: user.isProfessionalSeller,
        companyName: user.companyName,
        siret: user.siret,
        legalStatus: user.legalStatus,
        tvaNumber: user.tvaNumber,
        tvaCountry: user.tvaCountry,
        tvaVerified: user.tvaVerified,
        tvaVerifiedAt: user.tvaVerifiedAt,
        bankDetails: maskedBankDetails,
        stripeAccountComplete: user.stripeAccountComplete,
        averageRating: user.averageRating,
        reviewCount: user.reviewCount,
        createdAt: user.createdAt,
      });
    } catch (error) {
      console.error("Error fetching profile:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Update user profile
  app.patch("/api/user/profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { updateProfileSchema } = await import("@shared/schema");
      
      const validatedData = updateProfileSchema.parse(req.body);
      
      const updated = await storage.updateUser(userId, {
        ...validatedData,
        updatedAt: new Date(),
      });

      res.json({
        success: true,
        message: "Profil mis à jour",
        user: updated,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Données invalides", errors: error.errors });
      }
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Add/Update bank details
  app.post("/api/user/bank-details", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { bankDetailsSchema } = await import("@shared/schema");
      const { encryptBankDetails, validateIbanFormat, validateBicFormat, maskIban } = await import("./lib/encryption");
      
      const validatedData = bankDetailsSchema.parse(req.body);
      
      if (!validateIbanFormat(validatedData.iban)) {
        return res.status(400).json({ message: "IBAN invalide" });
      }
      
      if (validatedData.bic && !validateBicFormat(validatedData.bic)) {
        return res.status(400).json({ message: "BIC invalide" });
      }

      const encrypted = encryptBankDetails({
        iban: validatedData.iban.replace(/\s/g, "").toUpperCase(),
        bic: validatedData.bic?.replace(/\s/g, "").toUpperCase(),
        accountHolder: validatedData.accountHolder,
        bankCountry: validatedData.bankCountry.toUpperCase(),
      });

      await storage.updateUser(userId, {
        bankDetailsEncrypted: encrypted,
        bankAccountHolder: validatedData.accountHolder,
        bankCountry: validatedData.bankCountry.toUpperCase(),
        bankVerified: false,
        updatedAt: new Date(),
      });

      res.json({
        success: true,
        message: "Coordonnées bancaires enregistrées",
        maskedIban: maskIban(validatedData.iban),
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Données invalides", errors: error.errors });
      }
      console.error("Error saving bank details:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Update professional seller status
  app.put("/api/user/professional-status", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { professionalStatusSchema } = await import("@shared/schema");
      const { validateVatFormat, verifyVatWithVies } = await import("./lib/tva-service");
      
      const validatedData = professionalStatusSchema.parse(req.body);
      
      let tvaVerified = false;
      let tvaVerifiedAt = null;
      
      if (validatedData.isProfessionalSeller && validatedData.tvaNumber) {
        const formatCheck = validateVatFormat(validatedData.tvaNumber);
        if (!formatCheck.valid) {
          return res.status(400).json({ 
            message: formatCheck.error || "Format de numéro de TVA invalide" 
          });
        }
        
        const viesResult = await verifyVatWithVies(validatedData.tvaNumber);
        if (viesResult.valid) {
          tvaVerified = true;
          tvaVerifiedAt = new Date();
        }
      }

      await storage.updateUser(userId, {
        isProfessionalSeller: validatedData.isProfessionalSeller,
        companyName: validatedData.companyName || null,
        siret: validatedData.siret || null,
        legalStatus: validatedData.legalStatus || null,
        tvaNumber: validatedData.tvaNumber || null,
        tvaCountry: validatedData.tvaCountry || null,
        tvaVerified,
        tvaVerifiedAt,
        updatedAt: new Date(),
      });

      res.json({
        success: true,
        message: validatedData.isProfessionalSeller 
          ? "Statut professionnel activé" 
          : "Statut professionnel désactivé",
        tvaVerified,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Données invalides", errors: error.errors });
      }
      console.error("Error updating professional status:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Verify TVA number
  app.post("/api/user/verify-tva", isAuthenticated, async (req: any, res) => {
    try {
      const { tvaNumber } = req.body;
      
      if (!tvaNumber) {
        return res.status(400).json({ message: "Numéro de TVA requis" });
      }

      const { validateVatFormat, verifyVatWithVies } = await import("./lib/tva-service");
      
      const formatCheck = validateVatFormat(tvaNumber);
      if (!formatCheck.valid) {
        return res.status(400).json({ 
          valid: false,
          message: formatCheck.error 
        });
      }
      
      const viesResult = await verifyVatWithVies(tvaNumber);
      
      res.json({
        valid: viesResult.valid,
        countryCode: viesResult.countryCode,
        name: viesResult.name,
        address: viesResult.address,
        message: viesResult.valid 
          ? "Numéro de TVA vérifié avec succès" 
          : viesResult.error,
      });
    } catch (error) {
      console.error("Error verifying TVA:", error);
      res.status(500).json({ message: "Erreur lors de la vérification" });
    }
  });

  // ============================================
  // Analytics & AI Recommendations Routes
  // ============================================

  // Track user activity (listing views, searches, etc.)
  app.post("/api/analytics/track", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { activityType, listingId, listingType, destination, searchQuery, metadata } = req.body;
      
      if (!activityType) {
        return res.status(400).json({ message: "Type d'activité requis" });
      }

      await storage.trackUserActivity({
        userId,
        activityType,
        listingId,
        listingType,
        destination,
        searchQuery,
        metadata,
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Error tracking activity:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Get user analytics stats
  app.get("/api/analytics/stats", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const stats = await storage.getUserActivityStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error getting analytics stats:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Get popular destinations
  app.get("/api/analytics/popular-destinations", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const destinations = await storage.getPopularDestinations(limit);
      res.json(destinations);
    } catch (error) {
      console.error("Error getting popular destinations:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Get listing type distribution
  app.get("/api/analytics/listing-types", async (req, res) => {
    try {
      const types = await storage.getPopularListingTypes();
      res.json(types);
    } catch (error) {
      console.error("Error getting listing types:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Get AI-powered recommendations
  app.get("/api/recommendations", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Check for cached recommendations
      const cached = await storage.getAiRecommendation(userId);
      if (cached) {
        const recommendedListings = await Promise.all(
          cached.listingIds.map(id => storage.getListing(id))
        );
        return res.json({
          listings: recommendedListings.filter(Boolean),
          reasoning: cached.reasoning,
          fromCache: true,
        });
      }

      // Get user activity stats for AI context
      const activityStats = await storage.getUserActivityStats(userId);
      const allListings = await storage.getListings({ status: "active" as any });
      
      if (allListings.length === 0) {
        return res.json({ listings: [], reasoning: "Aucune annonce disponible", fromCache: false });
      }

      // Generate AI recommendations
      const OpenAI = (await import("openai")).default;
      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const listingSummaries = allListings.slice(0, 50).map(l => ({
        id: l.id,
        type: l.type,
        title: l.title,
        destination: l.destination,
        price: l.sellingPrice,
      }));

      const prompt = `Tu es un assistant de recommandation pour TROKANDA, une marketplace de revente de réservations de voyage.

Basé sur le profil utilisateur suivant :
- Types préférés : ${JSON.stringify(activityStats.topTypes)}
- Destinations favorites : ${JSON.stringify(activityStats.topDestinations)}
- Recherches récentes : ${JSON.stringify(activityStats.recentSearches)}

Et les annonces disponibles :
${JSON.stringify(listingSummaries, null, 2)}

Recommande les 6 meilleures annonces pour cet utilisateur. Réponds en JSON avec le format :
{
  "recommendedIds": ["id1", "id2", ...],
  "reasoning": "Explication courte en français de pourquoi ces annonces sont recommandées"
}

Si l'utilisateur n'a pas d'historique, recommande des annonces variées et populaires.`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
        max_tokens: 500,
      });

      const aiResponse = JSON.parse(completion.choices[0]?.message?.content || "{}");
      const recommendedIds = aiResponse.recommendedIds || [];
      const reasoning = aiResponse.reasoning || "Recommandations personnalisées basées sur vos préférences";

      // Cache the recommendations for 1 hour
      if (recommendedIds.length > 0) {
        await storage.saveAiRecommendation({
          userId,
          listingIds: recommendedIds,
          reasoning,
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        });
      }

      const recommendedListings = await Promise.all(
        recommendedIds.map((id: string) => storage.getListing(id))
      );

      res.json({
        listings: recommendedListings.filter(Boolean),
        reasoning,
        fromCache: false,
      });
    } catch (error) {
      console.error("Error generating recommendations:", error);
      // Fallback to popular listings if AI fails
      try {
        const fallbackListings = await storage.getListings({ status: "active" as any });
        res.json({
          listings: fallbackListings.slice(0, 6),
          reasoning: "Annonces populaires",
          fromCache: false,
          fallback: true,
        });
      } catch {
        res.status(500).json({ message: "Erreur serveur" });
      }
    }
  });

  // User feedback endpoint (for rating popups after actions like listing creation)
  app.post("/api/feedback", isAuthenticated, async (req: any, res) => {
    try {
      const { type, rating, comment, targetId, targetType } = req.body;
      const userId = req.user.id;

      if (!rating || rating < 1 || rating > 5) {
        return res.status(400).json({ message: "Note invalide (1-5 requis)" });
      }

      // Log feedback for now - in production could store in dedicated table
      console.log(`[Feedback] User ${userId} - Type: ${type}, Rating: ${rating}, Target: ${targetType}/${targetId}`);
      
      res.json({ 
        success: true, 
        message: "Merci pour votre avis !",
      });
    } catch (error) {
      console.error("Error saving feedback:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Get reviews for a specific seller (used on listing pages)
  app.get("/api/sellers/:sellerId/reviews", async (req, res) => {
    try {
      const { sellerId } = req.params;
      const limit = parseInt(req.query.limit as string) || 10;
      const offset = parseInt(req.query.offset as string) || 0;

      const result = await storage.getUserReviews(sellerId, limit, offset);
      
      // Get reviewer info for each review
      const reviewsWithUsers = await Promise.all(
        result.reviews.map(async (review) => {
          const reviewer = await storage.getUser(review.reviewerId);
          return {
            ...review,
            reviewerName: reviewer?.name || "Utilisateur",
            reviewerAvatar: reviewer?.avatarUrl,
          };
        })
      );

      res.json({
        reviews: reviewsWithUsers,
        total: result.total,
        stats: result.stats,
      });
    } catch (error) {
      console.error("Error getting seller reviews:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Advanced analytics for admin dashboard
  app.get("/api/admin/analytics", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const popularDestinations = await storage.getPopularDestinations(10);
      const listingTypes = await storage.getPopularListingTypes();
      const adminStats = await storage.getAdminStats();

      res.json({
        popularDestinations,
        listingTypes,
        ...adminStats,
      });
    } catch (error) {
      console.error("Error getting admin analytics:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // ==========================================
  // PUSH NOTIFICATIONS ROUTES
  // ==========================================

  // Get VAPID public key for client-side subscription
  app.get("/api/push/vapid-key", (req, res) => {
    const { getVapidPublicKey, isPushConfigured } = require("./push-service");
    res.json({ 
      publicKey: getVapidPublicKey(),
      isConfigured: isPushConfigured(),
    });
  });

  // Subscribe to push notifications
  app.post("/api/push/subscribe", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { endpoint, keys, userAgent, platform } = req.body;

      if (!endpoint || !keys?.p256dh || !keys?.auth) {
        return res.status(400).json({ message: "Données de subscription invalides" });
      }

      const subscription = await storage.createPushSubscription({
        userId,
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
        userAgent,
        platform,
        isActive: true,
      });

      res.json({ success: true, subscriptionId: subscription.id });
    } catch (error) {
      console.error("Error creating push subscription:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Unsubscribe from push notifications
  app.post("/api/push/unsubscribe", isAuthenticated, async (req: any, res) => {
    try {
      const { endpoint } = req.body;

      if (!endpoint) {
        return res.status(400).json({ message: "Endpoint requis" });
      }

      const deleted = await storage.deletePushSubscriptionByEndpoint(endpoint);
      
      res.json({ success: deleted });
    } catch (error) {
      console.error("Error removing push subscription:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Get user's push subscriptions
  app.get("/api/push/subscriptions", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const subscriptions = await storage.getPushSubscriptionsByUser(userId);
      
      res.json({ 
        subscriptions: subscriptions.map(s => ({
          id: s.id,
          platform: s.platform,
          isActive: s.isActive,
          createdAt: s.createdAt,
        })),
      });
    } catch (error) {
      console.error("Error fetching push subscriptions:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Test push notification (for debugging - only for admin)
  app.post("/api/push/test", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { sendPushNotification } = require("./push-service");
      
      const result = await sendPushNotification(userId, {
        title: "Test TROKANDA",
        body: "Les notifications push fonctionnent correctement !",
        url: "/",
      });

      res.json({ success: true, ...result });
    } catch (error) {
      console.error("Error sending test push:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  return httpServer;
}
