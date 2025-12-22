import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertListingSchema, insertMessageSchema, insertDisputeSchema } from "@shared/schema";
import { z } from "zod";
import { stripeService, calculateFees, COMMISSION } from "./stripeService";
import { getStripePublishableKey } from "./stripeClient";
import multer from "multer";
import path from "path";
import fs from "fs";
import { ObjectStorageService, ObjectNotFoundError, registerObjectStorageRoutes } from "./replit_integrations/object_storage";

// Initialize object storage service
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

  // Image upload endpoint for listings - uses cloud storage
  app.post("/api/upload/image", isAuthenticated, imageUpload.single("image"), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "Aucune image uploadée" });
      }
      
      // Get presigned URL for cloud storage upload
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      const objectPath = objectStorageService.normalizeObjectEntityPath(uploadURL);
      
      // Upload the file buffer directly to cloud storage
      const response = await fetch(uploadURL, {
        method: 'PUT',
        body: req.file.buffer,
        headers: {
          'Content-Type': req.file.mimetype,
        },
      });
      
      if (!response.ok) {
        throw new Error('Failed to upload to cloud storage');
      }
      
      // Set ACL policy to make the image public
      await objectStorageService.trySetObjectEntityAclPolicy(objectPath, {
        owner: req.user.claims.sub,
        visibility: 'public',
      });
      
      // Return the object path as the image URL
      const imageUrl = objectPath;
      res.json({ 
        success: true, 
        imageUrl,
        filename: path.basename(objectPath),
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
      
      const listings = await storage.getListings(filters);
      res.json(listings);
    } catch (error) {
      console.error("Error fetching listings:", error);
      res.status(500).json({ message: "Failed to fetch listings" });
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
  // STRIPE CONNECT ENDPOINTS (Seller Onboarding)
  // ============================================

  // Create a Stripe Connect Express account for the authenticated user (seller)
  app.post("/api/stripe/create-connect-account", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const result = await stripeService.createConnectAccount(userId, user.email || "");
      res.json(result);
    } catch (error: any) {
      console.error("Error creating Stripe Connect account:", error);
      res.status(400).json({ message: error.message || "Failed to create Stripe account" });
    }
  });

  // Generate onboarding link for the seller's Stripe account
  app.post("/api/stripe/create-account-link", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.stripeAccountId) {
        return res.status(400).json({ message: "User does not have a Stripe account. Create one first." });
      }

      const baseUrl = process.env.REPLIT_DEPLOYMENT === "true" 
        ? `https://${process.env.REPL_SLUG}.${process.env.REPLIT_OWNER}.repl.co`
        : process.env.REPLIT_DEV_DOMAIN 
          ? `https://${process.env.REPLIT_DEV_DOMAIN}`
          : `http://localhost:5000`;

      const result = await stripeService.createAccountLink(
        user.stripeAccountId,
        `${baseUrl}/seller/onboarding/refresh`,
        `${baseUrl}/seller/onboarding/complete`
      );
      res.json(result);
    } catch (error: any) {
      console.error("Error creating account link:", error);
      res.status(400).json({ message: error.message || "Failed to create onboarding link" });
    }
  });

  // Check the status of a seller's Stripe account
  app.get("/api/stripe/account-status", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.stripeAccountId) {
        return res.json({ 
          hasAccount: false,
          isComplete: false,
          message: "No Stripe account configured" 
        });
      }

      const status = await stripeService.checkAccountStatus(user.stripeAccountId);
      res.json({
        hasAccount: true,
        ...status,
      });
    } catch (error: any) {
      console.error("Error checking account status:", error);
      res.status(400).json({ message: error.message || "Failed to check account status" });
    }
  });

  // Create payment intent with Stripe Connect (for listings with verified sellers)
  // Falls back to non-Connect payment if seller hasn't onboarded
  app.post("/api/checkout/create-connect-payment-intent", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { listingId } = req.body;
      
      if (!listingId) {
        return res.status(400).json({ message: "Listing ID is required" });
      }

      // First, check if seller has Stripe Connect
      const listing = await storage.getListing(listingId);
      if (!listing) {
        return res.status(404).json({ message: "Listing not found" });
      }
      
      const seller = await storage.getUser(listing.sellerId);
      
      // Try Connect payment if seller has onboarded, otherwise use standard payment
      if (seller?.stripeAccountId) {
        try {
          const accountStatus = await stripeService.checkAccountStatus(seller.stripeAccountId);
          if (accountStatus.isComplete) {
            // Seller is fully onboarded - use Connect
            const result = await stripeService.createConnectPaymentIntent(listingId, userId);
            return res.json({ ...result, useConnect: true });
          }
        } catch (connectError) {
          console.log("Connect account check failed, falling back to standard payment");
        }
      }
      
      // Fallback: Use standard payment intent (platform holds funds)
      console.log(`Seller ${listing.sellerId} not onboarded - using standard payment for listing ${listingId}`);
      const result = await stripeService.createPaymentIntent(listingId, userId);
      res.json({ ...result, useConnect: false });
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
      
      // Capture payment and release funds to seller
      let fundsReleased = false;
      if (transaction.stripePaymentIntentId) {
        try {
          // First, capture the payment (for manual capture/escrow mode)
          const captureResult = await stripeService.capturePaymentIntent(transaction.stripePaymentIntentId);
          console.log(`Payment captured for transaction ${transaction.id}:`, captureResult.status);
          
          // Then release/track the escrow funds to seller
          await stripeService.releaseEscrowFunds(transaction.id);
          fundsReleased = true;
          console.log(`Escrow funds released for transaction ${transaction.id}`);
        } catch (paymentError: any) {
          console.error("Error capturing payment or releasing escrow:", paymentError);
          // Record the error but continue
          await storage.updateTransaction(transaction.id, {
            releaseError: paymentError.message,
          } as any);
        }
      }
      
      // Complete the transaction
      const completed = await storage.completeTransaction(req.params.id);
      await storage.updateListingStatus(transaction.listingId, "sold");
      
      // Add completion to status history
      await storage.addStatusHistory({
        transactionId: transaction.id,
        fromStatus: "receipt_confirmed",
        toStatus: "completed",
        changedBy: null,
        notes: fundsReleased ? "Fonds libérés et versés au vendeur" : "Transaction finalisée (libération des fonds en attente)",
      });
      
      // Get listing details for notification
      const listing = await storage.getListing(transaction.listingId);
      
      // Notify seller that receipt has been confirmed and funds released
      await storage.createNotification({
        userId: transaction.sellerId,
        type: "transaction_update",
        title: fundsReleased ? "Paiement reçu !" : "Transaction terminée",
        message: fundsReleased 
          ? `L'acheteur a confirmé la réception de "${listing?.title || 'votre vente'}". Les fonds ont été versés sur votre compte.`
          : `L'acheteur a confirmé la réception de "${listing?.title || 'votre vente'}". La transaction est terminée.`,
        actionUrl: `/transaction/${transaction.id}`,
      });
      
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
  // KYC VERIFICATION ROUTES
  // ==========================================

  // KYC document upload - using memory storage for cloud upload
  const kycUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
    fileFilter: (req, file, cb) => {
      const allowedTypes = ["image/jpeg", "image/png", "image/jpg", "application/pdf"];
      if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error("Type de fichier invalide. Seuls JPG, PNG et PDF sont acceptés."));
      }
    }
  });

  // Get current user's KYC status and documents
  app.get("/api/kyc/status", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "Utilisateur non trouvé" });
      }

      const documents = await storage.getKycDocumentsByUser(userId);

      res.json({
        status: user.kycStatus,
        submittedAt: user.kycSubmittedAt,
        verifiedAt: user.kycVerifiedAt,
        rejectionReason: user.kycRejectionReason,
        documents: documents.map(doc => ({
          id: doc.id,
          documentType: doc.documentType,
          fileName: doc.fileName,
          uploadedAt: doc.uploadedAt,
        })),
      });
    } catch (error) {
      console.error("Error fetching KYC status:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Upload a KYC document
  app.post("/api/kyc/upload", isAuthenticated, kycUpload.single("document"), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { documentType } = req.body;

      if (!req.file) {
        return res.status(400).json({ message: "Aucun fichier uploadé" });
      }

      const validTypes = ["id_front", "id_back", "selfie_with_id", "proof_of_address"];
      if (!documentType || !validTypes.includes(documentType)) {
        return res.status(400).json({ message: "Type de document invalide" });
      }

      // Check if user already has this document type
      const existingDocs = await storage.getKycDocumentsByUser(userId);
      const existingDoc = existingDocs.find(d => d.documentType === documentType);
      if (existingDoc) {
        // Delete existing document
        await storage.deleteKycDocument(existingDoc.id);
      }

      // Upload to cloud storage with private visibility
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
        throw new Error('Failed to upload to cloud storage');
      }

      // Set ACL policy to private (only owner can access)
      await objectStorageService.trySetObjectEntityAclPolicy(objectPath, {
        owner: userId,
        visibility: 'private',
      });

      // Save document record
      const kycDoc = await storage.createKycDocument({
        userId,
        documentType: documentType as "id_front" | "id_back" | "selfie_with_id" | "proof_of_address",
        fileUrl: objectPath,
        fileName: req.file.originalname,
        fileSize: req.file.size.toString(),
        mimeType: req.file.mimetype,
      });

      res.json({
        success: true,
        document: {
          id: kycDoc.id,
          documentType: kycDoc.documentType,
          fileName: kycDoc.fileName,
          uploadedAt: kycDoc.uploadedAt,
        },
      });
    } catch (error) {
      console.error("Error uploading KYC document:", error);
      res.status(500).json({ message: "Erreur lors de l'upload du document" });
    }
  });

  // Delete a KYC document
  app.delete("/api/kyc/documents/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const documents = await storage.getKycDocumentsByUser(userId);
      const doc = documents.find(d => d.id === req.params.id);

      if (!doc) {
        return res.status(404).json({ message: "Document non trouvé" });
      }

      await storage.deleteKycDocument(req.params.id);

      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting KYC document:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Submit KYC for verification
  app.post("/api/kyc/submit", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);

      if (!user) {
        return res.status(404).json({ message: "Utilisateur non trouvé" });
      }

      if (user.kycStatus === "pending") {
        return res.status(400).json({ message: "Votre demande est déjà en cours de vérification" });
      }

      if (user.kycStatus === "verified") {
        return res.status(400).json({ message: "Votre identité est déjà vérifiée" });
      }

      // Check required documents
      const documents = await storage.getKycDocumentsByUser(userId);
      const hasIdFront = documents.some(d => d.documentType === "id_front");
      const hasSelfie = documents.some(d => d.documentType === "selfie_with_id");

      if (!hasIdFront || !hasSelfie) {
        return res.status(400).json({ 
          message: "Documents requis manquants. Veuillez fournir au minimum le recto de votre pièce d'identité et un selfie avec celle-ci." 
        });
      }

      // Update status to pending
      await storage.updateUserKycStatus(userId, "pending");

      res.json({ success: true, message: "Votre demande de vérification a été soumise" });
    } catch (error) {
      console.error("Error submitting KYC:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Admin: Get all pending KYC requests
  app.get("/api/admin/kyc/pending", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const users = await storage.getUsersPendingKyc();

      const enrichedUsers = await Promise.all(
        users.map(async (user) => {
          const documents = await storage.getKycDocumentsByUser(user.id);
          return {
            id: user.id,
            name: user.name,
            email: user.email,
            avatarUrl: user.avatarUrl,
            kycStatus: user.kycStatus,
            kycSubmittedAt: user.kycSubmittedAt,
            documents: documents.map(d => ({
              id: d.id,
              documentType: d.documentType,
              fileName: d.fileName,
              fileUrl: d.fileUrl,
              uploadedAt: d.uploadedAt,
            })),
          };
        })
      );

      res.json({ users: enrichedUsers });
    } catch (error) {
      console.error("Error fetching pending KYC requests:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Admin: Approve KYC
  app.post("/api/admin/kyc/:userId/approve", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const adminId = req.user.claims.sub;
      const { userId } = req.params;

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "Utilisateur non trouvé" });
      }

      await storage.updateUserKycStatus(userId, "verified", adminId);

      // Create notification
      await storage.createNotification({
        userId,
        type: "kyc_approved",
        title: "Identité vérifiée",
        message: "Félicitations ! Votre identité a été vérifiée avec succès. Vous pouvez maintenant profiter de tous les avantages de la plateforme.",
        actionUrl: "/dashboard",
      });

      // Audit log
      await storage.createAdminAuditLog({
        adminId,
        action: "kyc_approved",
        targetType: "user",
        targetId: userId,
        details: { userName: user.name, userEmail: user.email },
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Error approving KYC:", error);
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Admin: Reject KYC
  app.post("/api/admin/kyc/:userId/reject", isAuthenticated, isAdminMiddleware, async (req: any, res) => {
    try {
      const adminId = req.user.claims.sub;
      const { userId } = req.params;
      const { reason } = req.body;

      if (!reason) {
        return res.status(400).json({ message: "Une raison de rejet est requise" });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "Utilisateur non trouvé" });
      }

      await storage.updateUserKycStatus(userId, "rejected", adminId, reason);

      // Create notification
      await storage.createNotification({
        userId,
        type: "kyc_rejected",
        title: "Vérification d'identité refusée",
        message: `Votre demande de vérification a été refusée. Motif : ${reason}. Vous pouvez soumettre de nouveaux documents.`,
        actionUrl: "/settings/kyc",
      });

      // Audit log
      await storage.createAdminAuditLog({
        adminId,
        action: "kyc_rejected",
        targetType: "user",
        targetId: userId,
        details: { userName: user.name, userEmail: user.email, reason },
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Error rejecting KYC:", error);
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

  return httpServer;
}
