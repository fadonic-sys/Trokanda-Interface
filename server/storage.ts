import { 
  type User, type InsertUser, type UpsertUser,
  type Listing, type InsertListing,
  type Transaction, type InsertTransaction, type UpdateTransaction,
  type Message, type InsertMessage,
  type Favorite, type InsertFavorite,
  type Dispute, type InsertDispute,
  type DisputeMessage, type InsertDisputeMessage,
  type TransactionStatusHistory, type InsertTransactionStatusHistory,
  type AdminAuditLog, type InsertAdminAuditLog,
  type ListingDocument, type InsertListingDocument,
  type Review, type InsertReview,
  type ReviewReport, type InsertReviewReport,
  type Notification, type InsertNotification,
  type UserActivity, type InsertUserActivity,
  type AiRecommendation, type InsertAiRecommendation,
  type KycDocument, type InsertKycDocument, type KycStatus,
  type Wallet, type InsertWallet,
  type WalletTransaction, type InsertWalletTransaction,
  type WithdrawalRequest, type InsertWithdrawalRequest, type WithdrawalStatus,
  type PushSubscription, type InsertPushSubscription,
  users, listings, transactions, messages, favorites, disputes, disputeMessages, transactionStatusHistory, adminAuditLog,
  listingDocuments, reviews, reviewReports, notifications, userActivities, aiRecommendations, kycDocuments,
  wallets, walletTransactions, withdrawalRequests, pushSubscriptions,
  type ListingStatus, type TransactionStatus, type DisputeStatus, type RefundType, type DocumentStatus, type ModerationStatus,
  KYC_WITHDRAWAL_THRESHOLD
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, desc, asc, ilike, gte, lte, inArray, sql } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByStripeAccountId(stripeAccountId: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<UpsertUser>): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserStripeAccount(userId: string, stripeAccountId: string): Promise<User | undefined>;
  updateStripeAccountStatus(stripeAccountId: string, isComplete: boolean): Promise<User | undefined>;
  
  getListings(filters?: {
    type?: string;
    destination?: string;
    minPrice?: number;
    maxPrice?: number;
    status?: ListingStatus;
    dateFrom?: string;
    dateTo?: string;
    includeAllModerationStatuses?: boolean;
  }): Promise<Listing[]>;
  getListing(id: string): Promise<Listing | undefined>;
  getListingsBySeller(sellerId: string): Promise<Listing[]>;
  createListing(listing: InsertListing): Promise<Listing>;
  updateListing(id: string, updates: Partial<InsertListing>): Promise<Listing | undefined>;
  updateListingStatus(id: string, status: ListingStatus): Promise<Listing | undefined>;
  deleteListing(id: string): Promise<boolean>;
  
  getTransaction(id: string): Promise<Transaction | undefined>;
  getTransactionsByUser(userId: string): Promise<Transaction[]>;
  getTransactionByListing(listingId: string): Promise<Transaction | undefined>;
  getTransactionsByListing(listingId: string): Promise<Transaction[]>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  updateTransaction(id: string, updates: UpdateTransaction): Promise<Transaction | undefined>;
  clearTransferDetails(id: string): Promise<Transaction | undefined>;
  updateTransactionStatus(id: string, status: TransactionStatus): Promise<Transaction | undefined>;
  updateTransactionDocument(id: string, documentUrl: string): Promise<Transaction | undefined>;
  updateTransactionValidation(id: string): Promise<Transaction | undefined>;
  completeTransaction(id: string): Promise<Transaction | undefined>;
  declareTransfer(id: string, notes?: string): Promise<Transaction | undefined>;
  confirmReceipt(id: string, rating?: string, comment?: string): Promise<Transaction | undefined>;
  markEscrowed(id: string): Promise<Transaction | undefined>;
  addStatusHistory(history: InsertTransactionStatusHistory): Promise<TransactionStatusHistory>;
  getTransactionStatusHistory(transactionId: string): Promise<TransactionStatusHistory[]>;
  
  getDispute(id: string): Promise<Dispute | undefined>;
  getDisputeByTransaction(transactionId: string): Promise<Dispute | undefined>;
  getDisputesByUser(userId: string): Promise<Dispute[]>;
  getAllDisputes(filters?: { status?: DisputeStatus; page?: number; limit?: number }): Promise<{ disputes: Dispute[]; total: number }>;
  createDispute(dispute: InsertDispute): Promise<Dispute>;
  updateDisputeStatus(id: string, status: DisputeStatus, resolution?: string): Promise<Dispute | undefined>;
  resolveDispute(id: string, resolution: DisputeStatus, resolvedBy: string, refundType: RefundType, refundAmount?: string, stripeRefundId?: string, notes?: string): Promise<Dispute | undefined>;
  
  // Dispute Messages
  getDisputeMessages(disputeId: string): Promise<DisputeMessage[]>;
  createDisputeMessage(message: InsertDisputeMessage): Promise<DisputeMessage>;
  
  // Admin Stats
  getDisputeStats(): Promise<{
    openDisputes: number;
    investigating: number;
    resolved: number;
    avgResolutionHours: number | null;
    disputeRatePct: number;
    totalRefunded: string;
  }>;
  
  getMessages(userId: string, otherUserId: string, listingId?: string): Promise<Message[]>;
  getConversations(userId: string): Promise<{userId: string; lastMessage: Message}[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  markMessagesAsRead(userId: string, senderId: string): Promise<void>;
  
  getFavorites(userId: string): Promise<Listing[]>;
  addFavorite(userId: string, listingId: string): Promise<Favorite>;
  removeFavorite(userId: string, listingId: string): Promise<boolean>;
  isFavorite(userId: string, listingId: string): Promise<boolean>;

  // Listing Documents
  getListingDocuments(listingId: string): Promise<ListingDocument[]>;
  getListingDocument(id: string): Promise<ListingDocument | undefined>;
  createListingDocument(document: InsertListingDocument): Promise<ListingDocument>;
  deleteListingDocument(id: string): Promise<boolean>;
  verifyListingDocument(id: string, status: DocumentStatus, verifiedBy: string, notes?: string): Promise<ListingDocument | undefined>;
  getPendingDocuments(limit?: number, offset?: number): Promise<{ documents: ListingDocument[]; total: number }>;
  
  // Reviews
  getReview(id: string): Promise<Review | undefined>;
  getReviewByTransaction(transactionId: string, reviewerId: string): Promise<Review | undefined>;
  getUserReviews(userId: string, limit?: number, offset?: number): Promise<{ reviews: Review[]; total: number; stats: any }>;
  getAllPlatformReviews(limit?: number, offset?: number): Promise<{ reviews: Review[]; total: number; stats: any }>;
  createReview(review: InsertReview): Promise<Review>;
  replyToReview(id: string, reply: string): Promise<Review | undefined>;
  canUserReview(transactionId: string, userId: string): Promise<{ canReview: boolean; reason?: string }>;
  updateUserRatingStats(userId: string): Promise<void>;
  
  // Review Reports
  createReviewReport(report: InsertReviewReport): Promise<ReviewReport>;
  
  // Notifications
  getUserNotifications(userId: string, limit?: number): Promise<Notification[]>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationAsRead(id: string): Promise<void>;
  getUnreadNotificationCount(userId: string): Promise<number>;
  
  // Enhanced Messaging
  getConversationsWithUnread(userId: string): Promise<any[]>;
  getUnreadMessageCount(userId: string): Promise<number>;
  
  // Admin Listing Moderation
  getPendingListings(limit?: number, offset?: number): Promise<{ listings: Listing[]; total: number }>;
  getArchivedListings(): Promise<Listing[]>;
  moderateListing(id: string, status: ModerationStatus, moderatedBy: string, reason?: string): Promise<Listing | undefined>;
  getAllUsers(filters?: { search?: string; isBanned?: boolean; page?: number; limit?: number }): Promise<{ users: User[]; total: number }>;
  banUser(userId: string, bannedBy: string, reason: string): Promise<User | undefined>;
  unbanUser(userId: string): Promise<User | undefined>;
  createAdminAuditLog(log: InsertAdminAuditLog): Promise<AdminAuditLog>;
  getAdminAuditLogs(limit?: number, offset?: number): Promise<{ logs: AdminAuditLog[]; total: number }>;
  getAdminStats(): Promise<any>;
  
  // User Activity Tracking
  trackUserActivity(activity: InsertUserActivity): Promise<UserActivity>;
  getUserActivities(userId: string, limit?: number): Promise<UserActivity[]>;
  getUserActivityStats(userId: string): Promise<any>;
  
  // AI Recommendations
  getAiRecommendation(userId: string): Promise<AiRecommendation | undefined>;
  saveAiRecommendation(recommendation: InsertAiRecommendation): Promise<AiRecommendation>;
  getPopularDestinations(limit?: number): Promise<{ destination: string; count: number }[]>;
  getPopularListingTypes(): Promise<{ type: string; count: number }[]>;
  
  // KYC Document Management
  createKycDocument(doc: InsertKycDocument): Promise<KycDocument>;
  getKycDocumentsByUser(userId: string): Promise<KycDocument[]>;
  deleteKycDocument(id: string): Promise<boolean>;
  updateUserKycStatus(userId: string, status: KycStatus, verifiedBy?: string, rejectionReason?: string): Promise<User | undefined>;
  getUsersPendingKyc(): Promise<User[]>;
  
  // Wallet Management
  getWallet(userId: string): Promise<Wallet | undefined>;
  getOrCreateWallet(userId: string): Promise<Wallet>;
  updateWalletBalances(walletId: string, updates: { pendingBalance?: string; availableBalance?: string; lockedBalance?: string; cashbackBalance?: string }): Promise<Wallet | undefined>;
  creditWallet(userId: string, amount: number, type: "sale" | "cashback" | "refund" | "unlock", referenceId?: string, referenceType?: string, description?: string): Promise<WalletTransaction>;
  debitWallet(userId: string, amount: number, type: "withdrawal" | "purchase" | "fee" | "lock", referenceId?: string, referenceType?: string, description?: string): Promise<WalletTransaction>;
  releasePendingFunds(userId: string, amount: number, referenceId?: string): Promise<WalletTransaction>;
  getWalletTransactions(walletId: string, limit?: number, offset?: number): Promise<{ transactions: WalletTransaction[]; total: number }>;
  
  // Withdrawal Requests
  createWithdrawalRequest(request: InsertWithdrawalRequest): Promise<WithdrawalRequest>;
  getWithdrawalRequest(id: string): Promise<WithdrawalRequest | undefined>;
  getUserWithdrawalRequests(userId: string): Promise<WithdrawalRequest[]>;
  getPendingWithdrawals(): Promise<WithdrawalRequest[]>;
  updateWithdrawalStatus(id: string, status: WithdrawalStatus, processedBy?: string, failureReason?: string, stripePayoutId?: string): Promise<WithdrawalRequest | undefined>;
  canWithdraw(userId: string, amount: number): Promise<{ allowed: boolean; reason?: string; message?: string; kycRequired?: boolean }>;
  
  // Admin Wallet Management
  getAllWallets(filters?: { search?: string; minBalance?: number; page?: number; limit?: number }): Promise<{ wallets: (Wallet & { user: User | null })[]; total: number }>;
  getWalletById(walletId: string): Promise<(Wallet & { user: User | null }) | undefined>;
  getAllWithdrawalRequests(filters?: { status?: WithdrawalStatus; page?: number; limit?: number }): Promise<{ withdrawals: (WithdrawalRequest & { user: User | null })[]; total: number }>;
  processWithdrawal(id: string, status: WithdrawalStatus, processedBy: string, notes?: string): Promise<WithdrawalRequest | undefined>;
  adminAdjustWallet(walletId: string, amount: number, type: "credit" | "debit", reason: string, adminId: string): Promise<WalletTransaction>;
  getWalletStats(): Promise<{ totalAvailable: number; totalPending: number; totalLocked: number; totalCashback: number; pendingWithdrawals: number; pendingWithdrawalsAmount: number; completedWithdrawalsThisMonth: number }>;
  
  createPushSubscription(subscription: InsertPushSubscription): Promise<PushSubscription>;
  getPushSubscriptionsByUser(userId: string): Promise<PushSubscription[]>;
  getPushSubscriptionByEndpoint(endpoint: string): Promise<PushSubscription | undefined>;
  updatePushSubscription(id: string, updates: Partial<InsertPushSubscription>): Promise<PushSubscription | undefined>;
  deletePushSubscription(id: string): Promise<boolean>;
  deletePushSubscriptionByEndpoint(endpoint: string): Promise<boolean>;
  deactivatePushSubscription(endpoint: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<UpsertUser>): Promise<User | undefined> {
    const [user] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    // Explicitly exclude isAdmin from updates to prevent privilege escalation
    const { isAdmin, ...safeUserData } = userData;
    const [user] = await db
      .insert(users)
      .values({ ...safeUserData, isAdmin: false })
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...safeUserData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getUserByStripeAccountId(stripeAccountId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.stripeAccountId, stripeAccountId));
    return user;
  }

  async updateUserStripeAccount(userId: string, stripeAccountId: string): Promise<User | undefined> {
    const [user] = await db.update(users).set({
      stripeAccountId,
      stripeOnboardingStartedAt: new Date(),
      updatedAt: new Date(),
    }).where(eq(users.id, userId)).returning();
    return user;
  }

  async updateStripeAccountStatus(stripeAccountId: string, isComplete: boolean): Promise<User | undefined> {
    const updateData: any = {
      stripeAccountComplete: isComplete,
      updatedAt: new Date(),
    };
    if (isComplete) {
      updateData.stripeOnboardingCompletedAt = new Date();
    }
    const [user] = await db.update(users).set(updateData).where(eq(users.stripeAccountId, stripeAccountId)).returning();
    return user;
  }

  async getListings(filters?: {
    type?: string;
    destination?: string;
    minPrice?: number;
    maxPrice?: number;
    status?: ListingStatus;
    dateFrom?: string;
    dateTo?: string;
    includeAllModerationStatuses?: boolean;
  }): Promise<Listing[]> {
    let query = db.select().from(listings);
    
    const conditions = [];
    
    if (filters?.status) {
      conditions.push(eq(listings.status, filters.status));
    } else {
      conditions.push(eq(listings.status, "active"));
    }
    
    // Only show approved listings in public search (unless explicitly requesting all)
    if (!filters?.includeAllModerationStatuses) {
      conditions.push(eq(listings.moderationStatus, "approved"));
    }
    
    if (filters?.type) {
      conditions.push(eq(listings.type, filters.type as any));
    }
    
    if (filters?.destination) {
      conditions.push(ilike(listings.destination, `%${filters.destination}%`));
    }
    
    if (filters?.minPrice) {
      conditions.push(gte(listings.sellingPrice, filters.minPrice.toString()));
    }
    
    if (filters?.maxPrice) {
      conditions.push(lte(listings.sellingPrice, filters.maxPrice.toString()));
    }
    
    if (filters?.dateFrom) {
      conditions.push(gte(listings.travelDate, filters.dateFrom));
    }
    
    if (filters?.dateTo) {
      conditions.push(lte(listings.travelDate, filters.dateTo));
    }
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }
    
    return await query.orderBy(desc(listings.createdAt));
  }

  async getListing(id: string): Promise<Listing | undefined> {
    const [listing] = await db.select().from(listings).where(eq(listings.id, id));
    return listing;
  }

  async getListingsBySeller(sellerId: string): Promise<Listing[]> {
    return await db.select().from(listings)
      .where(eq(listings.sellerId, sellerId))
      .orderBy(desc(listings.createdAt));
  }

  async createListing(insertListing: InsertListing): Promise<Listing> {
    const { originalPrice, sellingPrice, ...rest } = insertListing;
    const [listing] = await db.insert(listings).values({
      ...rest,
      originalPrice: String(originalPrice),
      sellingPrice: String(sellingPrice),
    } as any).returning();
    return listing;
  }

  async updateListing(id: string, updates: Partial<InsertListing>): Promise<Listing | undefined> {
    const updateData: any = { ...updates };
    if (updates.originalPrice) updateData.originalPrice = updates.originalPrice.toString();
    if (updates.sellingPrice) updateData.sellingPrice = updates.sellingPrice.toString();
    
    const [listing] = await db.update(listings).set(updateData).where(eq(listings.id, id)).returning();
    return listing;
  }

  async updateListingStatus(id: string, status: ListingStatus): Promise<Listing | undefined> {
    const [listing] = await db.update(listings).set({ status }).where(eq(listings.id, id)).returning();
    return listing;
  }

  async deleteListing(id: string): Promise<boolean> {
    const result = await db.delete(listings).where(eq(listings.id, id));
    return true;
  }

  async getTransaction(id: string): Promise<Transaction | undefined> {
    const [transaction] = await db.select().from(transactions).where(eq(transactions.id, id));
    return transaction;
  }

  async getTransactionsByUser(userId: string): Promise<Transaction[]> {
    return await db.select().from(transactions)
      .where(or(eq(transactions.buyerId, userId), eq(transactions.sellerId, userId)))
      .orderBy(desc(transactions.createdAt));
  }

  async getTransactionByListing(listingId: string): Promise<Transaction | undefined> {
    const [transaction] = await db.select().from(transactions).where(eq(transactions.listingId, listingId));
    return transaction;
  }

  async getTransactionsByListing(listingId: string): Promise<Transaction[]> {
    return await db.select().from(transactions).where(eq(transactions.listingId, listingId));
  }

  async createTransaction(insertTransaction: InsertTransaction): Promise<Transaction> {
    const [transaction] = await db.insert(transactions).values(insertTransaction).returning();
    return transaction;
  }

  async updateTransaction(id: string, updates: UpdateTransaction): Promise<Transaction | undefined> {
    const [transaction] = await db.update(transactions).set(updates as any).where(eq(transactions.id, id)).returning();
    return transaction;
  }

  async clearTransferDetails(id: string): Promise<Transaction | undefined> {
    const [transaction] = await db.update(transactions)
      .set({ 
        stripeTransferId: sql`null`,
        sellerAmount: sql`null`,
        fundsReleasedAt: sql`null`,
      } as any)
      .where(eq(transactions.id, id))
      .returning();
    return transaction;
  }

  async updateTransactionStatus(id: string, status: TransactionStatus): Promise<Transaction | undefined> {
    const updateData: any = { status };
    if (status === "completed") {
      updateData.completedAt = new Date();
    }
    const [transaction] = await db.update(transactions).set(updateData).where(eq(transactions.id, id)).returning();
    return transaction;
  }

  async updateTransactionDocument(id: string, documentUrl: string): Promise<Transaction | undefined> {
    const [transaction] = await db.update(transactions)
      .set({ transferDocumentUrl: documentUrl })
      .where(eq(transactions.id, id))
      .returning();
    return transaction;
  }

  async updateTransactionValidation(id: string): Promise<Transaction | undefined> {
    const [transaction] = await db.update(transactions)
      .set({ 
        status: "validated" as TransactionStatus,
        validatedAt: new Date()
      })
      .where(eq(transactions.id, id))
      .returning();
    return transaction;
  }

  async completeTransaction(id: string): Promise<Transaction | undefined> {
    const [transaction] = await db.update(transactions)
      .set({ 
        status: "completed" as TransactionStatus,
        completedAt: new Date(),
        fundsReleasedAt: new Date()
      })
      .where(eq(transactions.id, id))
      .returning();
    return transaction;
  }

  async getDispute(id: string): Promise<Dispute | undefined> {
    const [dispute] = await db.select().from(disputes).where(eq(disputes.id, id));
    return dispute;
  }

  async getDisputeByTransaction(transactionId: string): Promise<Dispute | undefined> {
    const [dispute] = await db.select().from(disputes).where(eq(disputes.transactionId, transactionId));
    return dispute;
  }

  async getDisputesByUser(userId: string): Promise<Dispute[]> {
    return await db.select().from(disputes)
      .where(eq(disputes.initiatorId, userId))
      .orderBy(desc(disputes.createdAt));
  }

  async createDispute(insertDispute: InsertDispute): Promise<Dispute> {
    const [dispute] = await db.insert(disputes).values(insertDispute).returning();
    return dispute;
  }

  async updateDisputeStatus(id: string, status: DisputeStatus, resolution?: string): Promise<Dispute | undefined> {
    const updateData: any = { status };
    if (resolution) {
      updateData.resolution = resolution;
    }
    if (status !== "open" && status !== "investigating" && status !== "awaiting_info") {
      updateData.resolvedAt = new Date();
    }
    const [dispute] = await db.update(disputes).set(updateData).where(eq(disputes.id, id)).returning();
    return dispute;
  }

  async getMessages(userId: string, otherUserId: string, listingId?: string): Promise<Message[]> {
    const conditions = [
      or(
        and(eq(messages.senderId, userId), eq(messages.receiverId, otherUserId)),
        and(eq(messages.senderId, otherUserId), eq(messages.receiverId, userId))
      )
    ];
    
    if (listingId) {
      conditions.push(eq(messages.listingId, listingId));
    }
    
    return await db.select().from(messages)
      .where(and(...conditions))
      .orderBy(asc(messages.createdAt));
  }

  async getConversations(userId: string): Promise<{userId: string; lastMessage: Message}[]> {
    const allMessages = await db.select().from(messages)
      .where(or(eq(messages.senderId, userId), eq(messages.receiverId, userId)))
      .orderBy(desc(messages.createdAt));
    
    const conversationsMap = new Map<string, Message>();
    
    for (const message of allMessages) {
      const otherUserId = message.senderId === userId ? message.receiverId : message.senderId;
      if (!conversationsMap.has(otherUserId)) {
        conversationsMap.set(otherUserId, message);
      }
    }
    
    return Array.from(conversationsMap.entries()).map(([otherUserId, lastMessage]) => ({
      userId: otherUserId,
      lastMessage,
    }));
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const [message] = await db.insert(messages).values(insertMessage).returning();
    return message;
  }

  async markMessagesAsRead(userId: string, senderId: string): Promise<void> {
    await db.update(messages)
      .set({ isRead: true })
      .where(and(eq(messages.receiverId, userId), eq(messages.senderId, senderId)));
  }

  async getFavorites(userId: string): Promise<Listing[]> {
    const userFavorites = await db.select().from(favorites).where(eq(favorites.userId, userId));
    
    if (userFavorites.length === 0) return [];
    
    const listingIds = userFavorites.map(f => f.listingId);
    return await db.select().from(listings).where(inArray(listings.id, listingIds));
  }

  async addFavorite(userId: string, listingId: string): Promise<Favorite> {
    const [favorite] = await db.insert(favorites).values({ userId, listingId }).returning();
    return favorite;
  }

  async removeFavorite(userId: string, listingId: string): Promise<boolean> {
    await db.delete(favorites).where(and(eq(favorites.userId, userId), eq(favorites.listingId, listingId)));
    return true;
  }

  async isFavorite(userId: string, listingId: string): Promise<boolean> {
    const [favorite] = await db.select().from(favorites)
      .where(and(eq(favorites.userId, userId), eq(favorites.listingId, listingId)));
    return !!favorite;
  }

  async declareTransfer(id: string, notes?: string): Promise<Transaction | undefined> {
    const [transaction] = await db.update(transactions)
      .set({ 
        status: "transfer_declared" as TransactionStatus,
        transferDeclaredAt: new Date(),
        transferNotes: notes || null,
      })
      .where(eq(transactions.id, id))
      .returning();
    return transaction;
  }

  async confirmReceipt(id: string, rating?: string, comment?: string): Promise<Transaction | undefined> {
    const [transaction] = await db.update(transactions)
      .set({ 
        status: "receipt_confirmed" as TransactionStatus,
        receiptConfirmedAt: new Date(),
        buyerRating: rating || null,
        buyerComment: comment || null,
      })
      .where(eq(transactions.id, id))
      .returning();
    return transaction;
  }

  async markEscrowed(id: string): Promise<Transaction | undefined> {
    const [transaction] = await db.update(transactions)
      .set({ 
        status: "escrowed" as TransactionStatus,
        escrowedAt: new Date(),
      })
      .where(eq(transactions.id, id))
      .returning();
    return transaction;
  }

  async addStatusHistory(history: InsertTransactionStatusHistory): Promise<TransactionStatusHistory> {
    const [record] = await db.insert(transactionStatusHistory).values(history).returning();
    return record;
  }

  async getTransactionStatusHistory(transactionId: string): Promise<TransactionStatusHistory[]> {
    return await db.select().from(transactionStatusHistory)
      .where(eq(transactionStatusHistory.transactionId, transactionId))
      .orderBy(desc(transactionStatusHistory.createdAt));
  }

  async getAllDisputes(filters?: { status?: DisputeStatus; page?: number; limit?: number }): Promise<{ disputes: Dispute[]; total: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 20;
    const offset = (page - 1) * limit;

    let query = db.select().from(disputes);
    
    if (filters?.status) {
      query = query.where(eq(disputes.status, filters.status)) as any;
    }

    const allDisputes = await query.orderBy(desc(disputes.createdAt));
    const total = allDisputes.length;
    const paginatedDisputes = allDisputes.slice(offset, offset + limit);

    return { disputes: paginatedDisputes, total };
  }

  async resolveDispute(
    id: string, 
    resolution: DisputeStatus, 
    resolvedBy: string, 
    refundType: RefundType, 
    refundAmount?: string, 
    stripeRefundId?: string, 
    notes?: string
  ): Promise<Dispute | undefined> {
    const [dispute] = await db.update(disputes)
      .set({
        status: resolution,
        resolution: notes,
        resolvedBy,
        refundType,
        refundAmount,
        stripeRefundId,
        resolvedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(disputes.id, id))
      .returning();
    return dispute;
  }

  async getDisputeMessages(disputeId: string): Promise<DisputeMessage[]> {
    return await db.select().from(disputeMessages)
      .where(eq(disputeMessages.disputeId, disputeId))
      .orderBy(asc(disputeMessages.createdAt));
  }

  async createDisputeMessage(message: InsertDisputeMessage): Promise<DisputeMessage> {
    const [created] = await db.insert(disputeMessages).values(message).returning();
    return created;
  }

  async getDisputeStats(periodDays?: number): Promise<{
    openDisputes: number;
    investigating: number;
    resolved: number;
    resolvedBuyer: number;
    resolvedSeller: number;
    resolvedPartial: number;
    avgResolutionHours: number | null;
    disputeRatePct: number;
    totalRefunded: string;
    byReason: { reason: string; count: number; percentage: number }[];
    timeline: { date: string; disputesOpened: number; disputesResolved: number }[];
  }> {
    const allDisputes = await db.select().from(disputes);
    const allTransactions = await db.select().from(transactions);
    
    // Filter by period if specified
    const cutoffDate = periodDays ? new Date(Date.now() - periodDays * 24 * 60 * 60 * 1000) : null;
    const periodDisputes = cutoffDate 
      ? allDisputes.filter(d => new Date(d.createdAt) >= cutoffDate)
      : allDisputes;
    const periodTransactions = cutoffDate
      ? allTransactions.filter(t => new Date(t.createdAt) >= cutoffDate)
      : allTransactions;

    const openDisputes = periodDisputes.filter(d => d.status === 'open').length;
    const investigating = periodDisputes.filter(d => d.status === 'investigating' || d.status === 'awaiting_info').length;
    const resolvedBuyer = periodDisputes.filter(d => d.status === 'resolved_buyer').length;
    const resolvedSeller = periodDisputes.filter(d => d.status === 'resolved_seller').length;
    const resolvedPartial = periodDisputes.filter(d => d.status === 'resolved_partial').length;
    const resolvedDisputes = periodDisputes.filter(d => 
      d.status === 'resolved_buyer' || d.status === 'resolved_seller' || d.status === 'resolved_partial' || d.status === 'closed'
    );
    const resolved = resolvedDisputes.length;

    // Calculate average resolution time in hours
    let avgResolutionHours: number | null = null;
    const resolvedWithTime = resolvedDisputes.filter(d => d.resolvedAt && d.createdAt);
    if (resolvedWithTime.length > 0) {
      const totalHours = resolvedWithTime.reduce((sum, d) => {
        const created = new Date(d.createdAt).getTime();
        const resolved = new Date(d.resolvedAt!).getTime();
        return sum + (resolved - created) / (1000 * 60 * 60);
      }, 0);
      avgResolutionHours = totalHours / resolvedWithTime.length;
    }

    // Dispute rate as percentage of total transactions
    const disputeRatePct = periodTransactions.length > 0 
      ? (periodDisputes.length / periodTransactions.length) * 100 
      : 0;

    // Total refunded amount
    const totalRefunded = periodDisputes
      .filter(d => d.refundAmount)
      .reduce((sum, d) => sum + parseFloat(d.refundAmount || '0'), 0)
      .toFixed(2);

    // Breakdown by reason
    const reasonCounts: Record<string, number> = {};
    periodDisputes.forEach(d => {
      const reason = d.reason || 'unknown';
      reasonCounts[reason] = (reasonCounts[reason] || 0) + 1;
    });
    const byReason = Object.entries(reasonCounts).map(([reason, count]) => ({
      reason,
      count,
      percentage: periodDisputes.length > 0 ? (count / periodDisputes.length) * 100 : 0
    })).sort((a, b) => b.count - a.count);

    // Timeline data (last 30 days or period)
    const days = periodDays || 30;
    const timeline: { date: string; disputesOpened: number; disputesResolved: number }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const opened = allDisputes.filter(d => 
        new Date(d.createdAt).toISOString().split('T')[0] === dateStr
      ).length;
      
      const closed = allDisputes.filter(d => 
        d.resolvedAt && new Date(d.resolvedAt).toISOString().split('T')[0] === dateStr
      ).length;
      
      timeline.push({ date: dateStr, disputesOpened: opened, disputesResolved: closed });
    }

    return {
      openDisputes,
      investigating,
      resolved,
      resolvedBuyer,
      resolvedSeller,
      resolvedPartial,
      avgResolutionHours,
      disputeRatePct,
      totalRefunded,
      byReason,
      timeline,
    };
  }

  // Calculate hours since dispute was opened
  calculateHoursOpen(createdAt: Date): number {
    return (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60);
  }

  // Admin audit log methods
  async createAuditLog(log: InsertAdminAuditLog): Promise<AdminAuditLog> {
    const [created] = await db.insert(adminAuditLog).values(log).returning();
    return created;
  }

  async getAuditLogs(filters?: { 
    adminId?: string; 
    targetType?: string; 
    targetId?: string;
    limit?: number;
  }): Promise<AdminAuditLog[]> {
    let query = db.select().from(adminAuditLog);
    
    if (filters?.adminId) {
      query = query.where(eq(adminAuditLog.adminId, filters.adminId)) as any;
    }
    if (filters?.targetType) {
      query = query.where(eq(adminAuditLog.targetType, filters.targetType)) as any;
    }
    if (filters?.targetId) {
      query = query.where(eq(adminAuditLog.targetId, filters.targetId)) as any;
    }

    const results = await query.orderBy(desc(adminAuditLog.createdAt));
    return filters?.limit ? results.slice(0, filters.limit) : results;
  }

  // ==========================================
  // LISTING DOCUMENTS
  // ==========================================
  
  async getListingDocuments(listingId: string): Promise<ListingDocument[]> {
    return db.select().from(listingDocuments)
      .where(eq(listingDocuments.listingId, listingId))
      .orderBy(desc(listingDocuments.uploadedAt));
  }

  async getListingDocument(id: string): Promise<ListingDocument | undefined> {
    const [doc] = await db.select().from(listingDocuments).where(eq(listingDocuments.id, id));
    return doc;
  }

  async createListingDocument(document: InsertListingDocument): Promise<ListingDocument> {
    const [created] = await db.insert(listingDocuments).values({
      ...document,
      documentType: document.documentType || "reservation_confirmation",
    } as any).returning();
    return created;
  }

  async deleteListingDocument(id: string): Promise<boolean> {
    const result = await db.delete(listingDocuments).where(eq(listingDocuments.id, id));
    return true;
  }

  async verifyListingDocument(
    id: string, 
    status: DocumentStatus, 
    verifiedBy: string, 
    notes?: string
  ): Promise<ListingDocument | undefined> {
    const [updated] = await db.update(listingDocuments)
      .set({
        status,
        verifiedBy,
        verifiedAt: new Date(),
        verificationNotes: notes,
      })
      .where(eq(listingDocuments.id, id))
      .returning();
    return updated;
  }

  async getPendingDocuments(limit = 50, offset = 0): Promise<{ documents: ListingDocument[]; total: number }> {
    const allPending = await db.select().from(listingDocuments)
      .where(eq(listingDocuments.status, "pending_verification"))
      .orderBy(asc(listingDocuments.uploadedAt));
    
    const documents = allPending.slice(offset, offset + limit);
    return { documents, total: allPending.length };
  }

  // ==========================================
  // REVIEWS
  // ==========================================

  async getReview(id: string): Promise<Review | undefined> {
    const [review] = await db.select().from(reviews).where(eq(reviews.id, id));
    return review;
  }

  async getReviewByTransaction(transactionId: string, reviewerId: string): Promise<Review | undefined> {
    const [review] = await db.select().from(reviews)
      .where(and(
        eq(reviews.transactionId, transactionId),
        eq(reviews.reviewerId, reviewerId)
      ));
    return review;
  }

  async getUserReviews(userId: string, limit = 20, offset = 0): Promise<{ reviews: Review[]; total: number; stats: any }> {
    const allReviews = await db.select().from(reviews)
      .where(eq(reviews.revieweeId, userId))
      .orderBy(desc(reviews.createdAt));
    
    const userReviews = allReviews.slice(offset, offset + limit);
    
    // Calculate stats
    const ratings = allReviews.map(r => parseInt(r.rating) || 0);
    const avgRating = ratings.length > 0 
      ? ratings.reduce((a, b) => a + b, 0) / ratings.length 
      : 0;
    
    const ratingCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    ratings.forEach(r => {
      if (r >= 1 && r <= 5) ratingCounts[r as keyof typeof ratingCounts]++;
    });

    return {
      reviews: userReviews,
      total: allReviews.length,
      stats: {
        averageRating: parseFloat(avgRating.toFixed(2)),
        totalReviews: allReviews.length,
        ratingBreakdown: ratingCounts,
      },
    };
  }

  async getAllPlatformReviews(limit = 50, offset = 0): Promise<{ reviews: Review[]; total: number; stats: any }> {
    const allReviews = await db.select().from(reviews)
      .orderBy(desc(reviews.createdAt));
    
    const paginatedReviews = allReviews.slice(offset, offset + limit);
    
    // Calculate stats
    const ratings = allReviews.map(r => parseInt(r.rating) || 0);
    const avgRating = ratings.length > 0 
      ? ratings.reduce((a, b) => a + b, 0) / ratings.length 
      : 0;
    
    const ratingCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    ratings.forEach(r => {
      if (r >= 1 && r <= 5) ratingCounts[r as keyof typeof ratingCounts]++;
    });

    return {
      reviews: paginatedReviews,
      total: allReviews.length,
      stats: {
        averageRating: parseFloat(avgRating.toFixed(2)),
        totalReviews: allReviews.length,
        ratingBreakdown: ratingCounts,
      },
    };
  }

  async createReview(review: InsertReview): Promise<Review> {
    const [created] = await db.insert(reviews).values(review).returning();
    // Update user rating stats
    await this.updateUserRatingStats(review.revieweeId);
    return created;
  }

  async replyToReview(id: string, reply: string): Promise<Review | undefined> {
    const [updated] = await db.update(reviews)
      .set({ reply, replyAt: new Date() })
      .where(eq(reviews.id, id))
      .returning();
    return updated;
  }

  async canUserReview(transactionId: string, userId: string): Promise<{ canReview: boolean; reason?: string }> {
    const transaction = await this.getTransaction(transactionId);
    if (!transaction) {
      return { canReview: false, reason: "Transaction non trouvée" };
    }

    if (transaction.status !== "completed") {
      return { canReview: false, reason: "Transaction non finalisée" };
    }

    const isBuyer = transaction.buyerId === userId;
    const isSeller = transaction.sellerId === userId;
    if (!isBuyer && !isSeller) {
      return { canReview: false, reason: "Vous ne faites pas partie de cette transaction" };
    }

    const existingReview = await this.getReviewByTransaction(transactionId, userId);
    if (existingReview) {
      return { canReview: false, reason: "Vous avez déjà noté cette transaction" };
    }

    return { canReview: true };
  }

  async updateUserRatingStats(userId: string): Promise<void> {
    const { stats } = await this.getUserReviews(userId);
    await db.update(users)
      .set({
        averageRating: stats.averageRating.toString(),
        reviewCount: stats.totalReviews.toString(),
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  // ==========================================
  // REVIEW REPORTS
  // ==========================================

  async createReviewReport(report: InsertReviewReport): Promise<ReviewReport> {
    const [created] = await db.insert(reviewReports).values(report as any).returning();
    return created;
  }

  // ==========================================
  // NOTIFICATIONS
  // ==========================================

  async getUserNotifications(userId: string, limit = 50): Promise<Notification[]> {
    return db.select().from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(limit);
  }

  async createNotification(notification: InsertNotification): Promise<Notification> {
    const [created] = await db.insert(notifications).values(notification as any).returning();
    return created;
  }

  async markNotificationAsRead(id: string): Promise<void> {
    await db.update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, id));
  }

  async getUnreadNotificationCount(userId: string): Promise<number> {
    const unread = await db.select().from(notifications)
      .where(and(
        eq(notifications.userId, userId),
        eq(notifications.isRead, false)
      ));
    return unread.length;
  }

  // ==========================================
  // ENHANCED MESSAGING
  // ==========================================

  async getConversationsWithUnread(userId: string): Promise<any[]> {
    const userMessages = await db.select().from(messages)
      .where(or(
        eq(messages.senderId, userId),
        eq(messages.receiverId, userId)
      ))
      .orderBy(desc(messages.createdAt));

    // Group by other party and listing
    const conversationsMap = new Map<string, {
      otherUserId: string;
      listingId: string | null;
      lastMessage: Message;
      unreadCount: number;
    }>();

    for (const msg of userMessages) {
      const otherUserId = msg.senderId === userId ? msg.receiverId : msg.senderId;
      const key = `${otherUserId}_${msg.listingId || 'none'}`;
      
      if (!conversationsMap.has(key)) {
        conversationsMap.set(key, {
          otherUserId,
          listingId: msg.listingId,
          lastMessage: msg,
          unreadCount: 0,
        });
      }
      
      // Count unread messages from other party
      if (msg.senderId !== userId && !msg.isRead) {
        const conv = conversationsMap.get(key)!;
        conv.unreadCount++;
      }
    }

    // Enrich with user and listing data
    const result = await Promise.all(
      Array.from(conversationsMap.values()).map(async (conv) => {
        const otherUser = await this.getUser(conv.otherUserId);
        const listing = conv.listingId ? await this.getListing(conv.listingId) : null;
        return {
          ...conv,
          // Return as 'user' for frontend compatibility
          user: otherUser ? { id: otherUser.id, name: otherUser.name, avatarUrl: otherUser.avatarUrl } : null,
          listing: listing ? { id: listing.id, title: listing.title, destination: listing.destination, type: listing.type } : null,
        };
      })
    );

    return result;
  }

  async getUnreadMessageCount(userId: string): Promise<number> {
    const unread = await db.select().from(messages)
      .where(and(
        eq(messages.receiverId, userId),
        eq(messages.isRead, false)
      ));
    return unread.length;
  }

  // ==========================================
  // ADMIN LISTING MODERATION
  // ==========================================

  async getPendingListings(limit = 20, offset = 0): Promise<{ listings: Listing[]; total: number }> {
    const pendingListings = await db.select().from(listings)
      .where(eq(listings.moderationStatus, "pending_review"))
      .orderBy(desc(listings.createdAt))
      .limit(limit)
      .offset(offset);
    
    const countResult = await db.select({ count: sql<number>`count(*)` }).from(listings)
      .where(eq(listings.moderationStatus, "pending_review"));
    
    return {
      listings: pendingListings,
      total: Number(countResult[0]?.count || 0),
    };
  }

  async getArchivedListings(): Promise<Listing[]> {
    return await db.select().from(listings)
      .where(or(eq(listings.status, "archived"), eq(listings.status, "sold")))
      .orderBy(desc(listings.createdAt));
  }

  async moderateListing(id: string, status: ModerationStatus, moderatedBy: string, reason?: string): Promise<Listing | undefined> {
    const updateData: any = {
      moderationStatus: status,
      moderatedBy,
      moderatedAt: new Date(),
    };
    
    if (reason) {
      updateData.rejectionReason = reason;
    }
    
    if (status === "approved") {
      updateData.status = "active";
    } else if (status === "rejected" || status === "suspended") {
      updateData.status = "cancelled";
    }
    
    const [updated] = await db.update(listings).set(updateData).where(eq(listings.id, id)).returning();
    return updated;
  }

  async getAllUsers(filters?: { search?: string; isBanned?: boolean; page?: number; limit?: number }): Promise<{ users: User[]; total: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 20;
    const offset = (page - 1) * limit;
    
    const conditions: any[] = [];
    
    if (filters?.search) {
      conditions.push(or(
        ilike(users.name, `%${filters.search}%`),
        ilike(users.email, `%${filters.search}%`)
      ));
    }
    
    if (filters?.isBanned !== undefined) {
      conditions.push(eq(users.isBanned, filters.isBanned));
    }
    
    let query = db.select().from(users);
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }
    
    const userList = await query.orderBy(desc(users.createdAt)).limit(limit).offset(offset);
    
    let countQuery = db.select({ count: sql<number>`count(*)` }).from(users);
    if (conditions.length > 0) {
      countQuery = countQuery.where(and(...conditions)) as any;
    }
    const countResult = await countQuery;
    
    return {
      users: userList,
      total: Number(countResult[0]?.count || 0),
    };
  }

  async banUser(userId: string, bannedBy: string, reason: string): Promise<User | undefined> {
    const [updated] = await db.update(users).set({
      isBanned: true,
      bannedAt: new Date(),
      bannedBy,
      banReason: reason,
      updatedAt: new Date(),
    }).where(eq(users.id, userId)).returning();
    return updated;
  }

  async unbanUser(userId: string): Promise<User | undefined> {
    const [updated] = await db.update(users).set({
      isBanned: false,
      bannedAt: null,
      bannedBy: null,
      banReason: null,
      updatedAt: new Date(),
    }).where(eq(users.id, userId)).returning();
    return updated;
  }

  async createAdminAuditLog(log: InsertAdminAuditLog): Promise<AdminAuditLog> {
    const [created] = await db.insert(adminAuditLog).values(log as any).returning();
    return created;
  }

  async getAdminAuditLogs(limit = 50, offset = 0): Promise<{ logs: AdminAuditLog[]; total: number }> {
    const logs = await db.select().from(adminAuditLog)
      .orderBy(desc(adminAuditLog.createdAt))
      .limit(limit)
      .offset(offset);
    
    const countResult = await db.select({ count: sql<number>`count(*)` }).from(adminAuditLog);
    
    return {
      logs,
      total: Number(countResult[0]?.count || 0),
    };
  }

  async getAdminStats(): Promise<any> {
    const totalUsers = await db.select({ count: sql<number>`count(*)` }).from(users);
    const bannedUsers = await db.select({ count: sql<number>`count(*)` }).from(users).where(eq(users.isBanned, true));
    const totalListings = await db.select({ count: sql<number>`count(*)` }).from(listings);
    const pendingListings = await db.select({ count: sql<number>`count(*)` }).from(listings).where(eq(listings.moderationStatus, "pending_review"));
    const activeListings = await db.select({ count: sql<number>`count(*)` }).from(listings).where(eq(listings.status, "active"));
    const totalTransactions = await db.select({ count: sql<number>`count(*)` }).from(transactions);
    const completedTransactions = await db.select({ count: sql<number>`count(*)` }).from(transactions).where(eq(transactions.status, "completed"));
    const openDisputes = await db.select({ count: sql<number>`count(*)` }).from(disputes).where(eq(disputes.status, "open"));
    
    // Financial metrics - sum of fees from completed transactions
    const financialData = await db.select({
      totalVolume: sql<string>`COALESCE(SUM(CAST(amount AS DECIMAL)), 0)`,
      totalPlatformFees: sql<string>`COALESCE(SUM(CAST(platform_fee AS DECIMAL)), 0)`,
      totalBuyerFees: sql<string>`COALESCE(SUM(CAST(buyer_fee AS DECIMAL)), 0)`,
      totalSellerFees: sql<string>`COALESCE(SUM(CAST(seller_fee AS DECIMAL)), 0)`,
    }).from(transactions).where(eq(transactions.status, "completed"));

    // Monthly revenue data for the last 6 months
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    
    const monthlyRevenueData = await db.select({
      month: sql<string>`TO_CHAR(created_at, 'YYYY-MM')`,
      volume: sql<string>`COALESCE(SUM(CAST(amount AS DECIMAL)), 0)`,
      platformFees: sql<string>`COALESCE(SUM(CAST(platform_fee AS DECIMAL)), 0)`,
      transactionCount: sql<number>`COUNT(*)`,
    })
    .from(transactions)
    .where(and(
      eq(transactions.status, "completed"),
      gte(transactions.createdAt, sixMonthsAgo)
    ))
    .groupBy(sql`TO_CHAR(created_at, 'YYYY-MM')`)
    .orderBy(sql`TO_CHAR(created_at, 'YYYY-MM')`);

    // Transaction status breakdown
    const statusCounts = await db.select({
      status: transactions.status,
      count: sql<number>`COUNT(*)`,
    })
    .from(transactions)
    .groupBy(transactions.status);

    // Recent transactions for activity feed
    const recentTransactions = await db.select()
      .from(transactions)
      .orderBy(desc(transactions.createdAt))
      .limit(5);

    const recentTransactionsWithDetails = await Promise.all(
      recentTransactions.map(async (t) => {
        const listing = await this.getListing(t.listingId);
        const buyer = await this.getUser(t.buyerId);
        const seller = await this.getUser(t.sellerId);
        return {
          id: t.id,
          amount: t.amount,
          platformFee: t.platformFee,
          status: t.status,
          createdAt: t.createdAt,
          listingTitle: listing?.title || "Annonce supprimée",
          buyerName: buyer?.name || "Utilisateur inconnu",
          sellerName: seller?.name || "Utilisateur inconnu",
        };
      })
    );

    return {
      users: {
        total: Number(totalUsers[0]?.count || 0),
        banned: Number(bannedUsers[0]?.count || 0),
      },
      listings: {
        total: Number(totalListings[0]?.count || 0),
        pending: Number(pendingListings[0]?.count || 0),
        active: Number(activeListings[0]?.count || 0),
      },
      transactions: {
        total: Number(totalTransactions[0]?.count || 0),
        completed: Number(completedTransactions[0]?.count || 0),
        statusBreakdown: statusCounts.reduce((acc, s) => {
          acc[s.status] = Number(s.count);
          return acc;
        }, {} as Record<string, number>),
      },
      disputes: {
        open: Number(openDisputes[0]?.count || 0),
      },
      finance: {
        totalVolume: parseFloat(financialData[0]?.totalVolume || "0"),
        totalPlatformFees: parseFloat(financialData[0]?.totalPlatformFees || "0"),
        totalBuyerFees: parseFloat(financialData[0]?.totalBuyerFees || "0"),
        totalSellerFees: parseFloat(financialData[0]?.totalSellerFees || "0"),
        totalCommissions: parseFloat(financialData[0]?.totalPlatformFees || "0") + 
                          parseFloat(financialData[0]?.totalBuyerFees || "0") + 
                          parseFloat(financialData[0]?.totalSellerFees || "0"),
      },
      monthlyRevenue: monthlyRevenueData.map(m => ({
        month: m.month,
        volume: parseFloat(m.volume || "0"),
        platformFees: parseFloat(m.platformFees || "0"),
        transactionCount: Number(m.transactionCount || 0),
      })),
      recentTransactions: recentTransactionsWithDetails,
    };
  }

  // User Activity Tracking
  async trackUserActivity(activity: InsertUserActivity): Promise<UserActivity> {
    const [result] = await db.insert(userActivities).values(activity as any).returning();
    return result;
  }

  async getUserActivities(userId: string, limit: number = 50): Promise<UserActivity[]> {
    return db.select().from(userActivities)
      .where(eq(userActivities.userId, userId))
      .orderBy(desc(userActivities.createdAt))
      .limit(limit);
  }

  async getUserActivityStats(userId: string): Promise<any> {
    const activities = await db.select().from(userActivities)
      .where(eq(userActivities.userId, userId));
    
    const viewsByType: Record<string, number> = {};
    const viewsByDestination: Record<string, number> = {};
    const searchQueries: string[] = [];
    
    for (const activity of activities) {
      if (activity.activityType === "listing_view" || activity.activityType === "listing_favorite") {
        if (activity.listingType) {
          viewsByType[activity.listingType] = (viewsByType[activity.listingType] || 0) + 1;
        }
        if (activity.destination) {
          viewsByDestination[activity.destination] = (viewsByDestination[activity.destination] || 0) + 1;
        }
      }
      if (activity.activityType === "listing_search" && activity.searchQuery) {
        searchQueries.push(activity.searchQuery);
      }
    }

    const topTypes = Object.entries(viewsByType)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([type, count]) => ({ type, count }));

    const topDestinations = Object.entries(viewsByDestination)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([destination, count]) => ({ destination, count }));

    return {
      totalActivities: activities.length,
      topTypes,
      topDestinations,
      recentSearches: Array.from(new Set(searchQueries)).slice(0, 10),
    };
  }

  // AI Recommendations
  async getAiRecommendation(userId: string): Promise<AiRecommendation | undefined> {
    const [result] = await db.select().from(aiRecommendations)
      .where(and(
        eq(aiRecommendations.userId, userId),
        gte(aiRecommendations.expiresAt, new Date())
      ))
      .orderBy(desc(aiRecommendations.generatedAt))
      .limit(1);
    return result;
  }

  async saveAiRecommendation(recommendation: InsertAiRecommendation): Promise<AiRecommendation> {
    const [result] = await db.insert(aiRecommendations).values(recommendation).returning();
    return result;
  }

  async getPopularDestinations(limit: number = 10): Promise<{ destination: string; count: number }[]> {
    const results = await db.select({
      destination: listings.destination,
      count: sql<number>`count(*)::int`
    })
    .from(listings)
    .where(eq(listings.moderationStatus, "approved"))
    .groupBy(listings.destination)
    .orderBy(desc(sql`count(*)`))
    .limit(limit);
    
    return results;
  }

  async getPopularListingTypes(): Promise<{ type: string; count: number }[]> {
    const results = await db.select({
      type: listings.type,
      count: sql<number>`count(*)::int`
    })
    .from(listings)
    .where(eq(listings.moderationStatus, "approved"))
    .groupBy(listings.type)
    .orderBy(desc(sql`count(*)`));
    
    return results;
  }

  // KYC Document Management
  async createKycDocument(doc: InsertKycDocument): Promise<KycDocument> {
    const [kycDoc] = await db.insert(kycDocuments).values(doc).returning();
    return kycDoc;
  }

  async getKycDocumentsByUser(userId: string): Promise<KycDocument[]> {
    return await db.select().from(kycDocuments)
      .where(eq(kycDocuments.userId, userId))
      .orderBy(desc(kycDocuments.uploadedAt));
  }

  async deleteKycDocument(id: string): Promise<boolean> {
    const result = await db.delete(kycDocuments).where(eq(kycDocuments.id, id));
    return true;
  }

  async updateUserKycStatus(userId: string, status: KycStatus, verifiedBy?: string, rejectionReason?: string): Promise<User | undefined> {
    const updateData: any = {
      kycStatus: status,
      updatedAt: new Date(),
    };

    if (status === "pending") {
      updateData.kycSubmittedAt = new Date();
    } else if (status === "verified") {
      updateData.kycVerifiedAt = new Date();
      updateData.kycVerifiedBy = verifiedBy;
      updateData.kycRejectionReason = null;
    } else if (status === "rejected") {
      updateData.kycRejectionReason = rejectionReason;
      updateData.kycVerifiedBy = verifiedBy;
    } else if (status === "not_started") {
      updateData.kycSubmittedAt = null;
      updateData.kycVerifiedAt = null;
      updateData.kycVerifiedBy = null;
      updateData.kycRejectionReason = null;
    }

    const [user] = await db.update(users)
      .set(updateData)
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async getUsersPendingKyc(): Promise<User[]> {
    return await db.select().from(users)
      .where(eq(users.kycStatus, "pending"))
      .orderBy(asc(users.kycSubmittedAt));
  }

  // Wallet Management
  async getWallet(userId: string): Promise<Wallet | undefined> {
    const [wallet] = await db.select().from(wallets).where(eq(wallets.userId, userId));
    return wallet;
  }

  async getOrCreateWallet(userId: string): Promise<Wallet> {
    let wallet = await this.getWallet(userId);
    if (!wallet) {
      const [newWallet] = await db.insert(wallets).values({ userId }).returning();
      wallet = newWallet;
    }
    return wallet;
  }

  async updateWalletBalances(walletId: string, updates: { pendingBalance?: string; availableBalance?: string; lockedBalance?: string; cashbackBalance?: string }): Promise<Wallet | undefined> {
    const [wallet] = await db.update(wallets)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(wallets.id, walletId))
      .returning();
    return wallet;
  }

  async creditWallet(userId: string, amount: number, type: "sale" | "cashback" | "refund" | "unlock", referenceId?: string, referenceType?: string, description?: string): Promise<WalletTransaction> {
    const wallet = await this.getOrCreateWallet(userId);
    
    let newBalance: number;
    let balanceField: keyof typeof wallet;
    
    if (type === "sale") {
      newBalance = parseFloat(wallet.pendingBalance) + amount;
      await this.updateWalletBalances(wallet.id, { pendingBalance: newBalance.toFixed(2) });
      balanceField = "pendingBalance";
    } else if (type === "cashback") {
      newBalance = parseFloat(wallet.cashbackBalance) + amount;
      await this.updateWalletBalances(wallet.id, { cashbackBalance: newBalance.toFixed(2) });
      balanceField = "cashbackBalance";
    } else {
      newBalance = parseFloat(wallet.availableBalance) + amount;
      await this.updateWalletBalances(wallet.id, { availableBalance: newBalance.toFixed(2) });
      balanceField = "availableBalance";
    }
    
    const [transaction] = await db.insert(walletTransactions).values({
      walletId: wallet.id,
      type,
      direction: "credit",
      amount: amount.toFixed(2),
      balanceAfter: newBalance.toFixed(2),
      status: "completed",
      referenceId,
      referenceType,
      description,
    }).returning();
    
    return transaction;
  }

  async debitWallet(userId: string, amount: number, type: "withdrawal" | "purchase" | "fee" | "lock", referenceId?: string, referenceType?: string, description?: string): Promise<WalletTransaction> {
    const wallet = await this.getOrCreateWallet(userId);
    
    let newBalance: number;
    
    if (type === "lock") {
      const available = parseFloat(wallet.availableBalance);
      if (available < amount) {
        throw new Error("Insufficient available balance");
      }
      const newAvailable = available - amount;
      const newLocked = parseFloat(wallet.lockedBalance) + amount;
      await this.updateWalletBalances(wallet.id, { 
        availableBalance: newAvailable.toFixed(2),
        lockedBalance: newLocked.toFixed(2)
      });
      newBalance = newLocked;
    } else {
      const available = parseFloat(wallet.availableBalance);
      if (available < amount) {
        throw new Error("Insufficient available balance");
      }
      newBalance = available - amount;
      await this.updateWalletBalances(wallet.id, { availableBalance: newBalance.toFixed(2) });
    }
    
    const [transaction] = await db.insert(walletTransactions).values({
      walletId: wallet.id,
      type,
      direction: "debit",
      amount: amount.toFixed(2),
      balanceAfter: newBalance.toFixed(2),
      status: "completed",
      referenceId,
      referenceType,
      description,
    }).returning();
    
    return transaction;
  }

  async releasePendingFunds(userId: string, amount: number, referenceId?: string): Promise<WalletTransaction> {
    const wallet = await this.getOrCreateWallet(userId);
    const pending = parseFloat(wallet.pendingBalance);
    
    if (pending < amount) {
      throw new Error("Insufficient pending balance");
    }
    
    const newPending = pending - amount;
    const newAvailable = parseFloat(wallet.availableBalance) + amount;
    
    await this.updateWalletBalances(wallet.id, {
      pendingBalance: newPending.toFixed(2),
      availableBalance: newAvailable.toFixed(2),
    });
    
    const [transaction] = await db.insert(walletTransactions).values({
      walletId: wallet.id,
      type: "release",
      direction: "credit",
      amount: amount.toFixed(2),
      balanceAfter: newAvailable.toFixed(2),
      status: "completed",
      referenceId,
      referenceType: "transaction",
      description: "Libération des fonds en attente",
    }).returning();
    
    return transaction;
  }

  async getWalletTransactions(walletId: string, limit: number = 50, offset: number = 0): Promise<{ transactions: WalletTransaction[]; total: number }> {
    const txList = await db.select().from(walletTransactions)
      .where(eq(walletTransactions.walletId, walletId))
      .orderBy(desc(walletTransactions.createdAt))
      .limit(limit)
      .offset(offset);
    
    const [countResult] = await db.select({ count: sql`count(*)::int` }).from(walletTransactions)
      .where(eq(walletTransactions.walletId, walletId));
    
    return {
      transactions: txList,
      total: countResult?.count as number || 0,
    };
  }

  // Withdrawal Requests
  async createWithdrawalRequest(request: InsertWithdrawalRequest): Promise<WithdrawalRequest> {
    const [withdrawal] = await db.insert(withdrawalRequests).values(request).returning();
    return withdrawal;
  }

  async getWithdrawalRequest(id: string): Promise<WithdrawalRequest | undefined> {
    const [request] = await db.select().from(withdrawalRequests).where(eq(withdrawalRequests.id, id));
    return request;
  }

  async getUserWithdrawalRequests(userId: string): Promise<WithdrawalRequest[]> {
    return await db.select().from(withdrawalRequests)
      .where(eq(withdrawalRequests.userId, userId))
      .orderBy(desc(withdrawalRequests.createdAt));
  }

  async getPendingWithdrawals(): Promise<WithdrawalRequest[]> {
    return await db.select().from(withdrawalRequests)
      .where(or(
        eq(withdrawalRequests.status, "pending"),
        eq(withdrawalRequests.status, "processing")
      ))
      .orderBy(asc(withdrawalRequests.createdAt));
  }

  async updateWithdrawalStatus(id: string, status: WithdrawalStatus, processedBy?: string, failureReason?: string, stripePayoutId?: string): Promise<WithdrawalRequest | undefined> {
    const updateData: any = {
      status,
      updatedAt: new Date(),
    };
    
    if (status === "completed" || status === "failed") {
      updateData.processedAt = new Date();
      updateData.processedBy = processedBy;
    }
    
    if (failureReason) {
      updateData.failureReason = failureReason;
    }
    
    if (stripePayoutId) {
      updateData.stripePayoutId = stripePayoutId;
    }
    
    const [request] = await db.update(withdrawalRequests)
      .set(updateData)
      .where(eq(withdrawalRequests.id, id))
      .returning();
    
    return request;
  }

  async canWithdraw(userId: string, amount: number): Promise<{ allowed: boolean; reason?: string; message?: string; kycRequired?: boolean }> {
    const user = await this.getUser(userId);
    if (!user) {
      return { allowed: false, reason: "USER_NOT_FOUND", message: "Utilisateur non trouvé" };
    }
    
    const wallet = await this.getWallet(userId);
    if (!wallet) {
      return { allowed: false, reason: "NO_WALLET", message: "Aucun portefeuille trouvé" };
    }
    
    const availableBalance = parseFloat(wallet.availableBalance);
    if (availableBalance < amount) {
      return { allowed: false, reason: "INSUFFICIENT_FUNDS", message: "Solde disponible insuffisant" };
    }
    
    if (amount >= KYC_WITHDRAWAL_THRESHOLD) {
      if (user.kycStatus !== "verified") {
        return { 
          allowed: false, 
          reason: "KYC_REQUIRED", 
          message: `Une vérification d'identité est requise pour retirer ${KYC_WITHDRAWAL_THRESHOLD}€ ou plus.`,
          kycRequired: true
        };
      }
    }
    
    return { allowed: true };
  }

  // Admin Wallet Management
  async getAllWallets(filters?: { search?: string; minBalance?: number; page?: number; limit?: number }): Promise<{ wallets: (Wallet & { user: User | null })[]; total: number }> {
    const page = filters?.page ?? 1;
    const limit = filters?.limit ?? 20;
    const offset = (page - 1) * limit;

    let baseQuery = db.select({
      wallet: wallets,
      user: users,
    }).from(wallets)
      .leftJoin(users, eq(wallets.userId, users.id))
      .$dynamic();

    const conditions: any[] = [];
    
    if (filters?.search) {
      conditions.push(
        or(
          ilike(users.email, `%${filters.search}%`),
          ilike(users.name, `%${filters.search}%`)
        )
      );
    }
    
    if (filters?.minBalance !== undefined) {
      conditions.push(
        gte(sql`CAST(${wallets.availableBalance} AS NUMERIC) + CAST(${wallets.pendingBalance} AS NUMERIC)`, filters.minBalance)
      );
    }

    if (conditions.length > 0) {
      baseQuery = baseQuery.where(and(...conditions));
    }

    const results = await baseQuery
      .orderBy(desc(wallets.updatedAt))
      .limit(limit)
      .offset(offset);

    const [countResult] = await db.select({ count: sql<number>`count(*)` })
      .from(wallets)
      .leftJoin(users, eq(wallets.userId, users.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    return {
      wallets: results.map(r => ({ ...r.wallet, user: r.user })),
      total: Number(countResult?.count ?? 0),
    };
  }

  async getWalletById(walletId: string): Promise<(Wallet & { user: User | null }) | undefined> {
    const [result] = await db.select({
      wallet: wallets,
      user: users,
    }).from(wallets)
      .leftJoin(users, eq(wallets.userId, users.id))
      .where(eq(wallets.id, walletId));
    
    if (!result) return undefined;
    return { ...result.wallet, user: result.user };
  }

  async getAllWithdrawalRequests(filters?: { status?: WithdrawalStatus; page?: number; limit?: number }): Promise<{ withdrawals: (WithdrawalRequest & { user: User | null })[]; total: number }> {
    const page = filters?.page ?? 1;
    const limit = filters?.limit ?? 20;
    const offset = (page - 1) * limit;

    let baseQuery = db.select({
      withdrawal: withdrawalRequests,
      user: users,
    }).from(withdrawalRequests)
      .leftJoin(users, eq(withdrawalRequests.userId, users.id))
      .$dynamic();

    if (filters?.status) {
      baseQuery = baseQuery.where(eq(withdrawalRequests.status, filters.status));
    }

    const results = await baseQuery
      .orderBy(desc(withdrawalRequests.createdAt))
      .limit(limit)
      .offset(offset);

    const countCondition = filters?.status ? eq(withdrawalRequests.status, filters.status) : undefined;
    const [countResult] = await db.select({ count: sql<number>`count(*)` })
      .from(withdrawalRequests)
      .where(countCondition);

    return {
      withdrawals: results.map(r => ({ ...r.withdrawal, user: r.user })),
      total: Number(countResult?.count ?? 0),
    };
  }

  async processWithdrawal(id: string, status: WithdrawalStatus, processedBy: string, notes?: string): Promise<WithdrawalRequest | undefined> {
    const withdrawal = await this.getWithdrawalRequest(id);
    if (!withdrawal) return undefined;

    const updateData: any = {
      status,
      processedBy,
      processedAt: new Date(),
      updatedAt: new Date(),
    };

    if (notes) {
      updateData.failureReason = notes;
    }

    const [updated] = await db.update(withdrawalRequests)
      .set(updateData)
      .where(eq(withdrawalRequests.id, id))
      .returning();

    if (status === "completed") {
      await this.createAdminAuditLog({
        adminId: processedBy,
        action: "withdrawal_approved",
        targetType: "withdrawal",
        targetId: id,
        details: { amount: withdrawal.amount, userId: withdrawal.userId },
      });
    } else if (status === "failed" || status === "cancelled") {
      const wallet = await this.getWallet(withdrawal.userId);
      if (wallet) {
        const newAvailable = parseFloat(wallet.availableBalance) + parseFloat(withdrawal.amount);
        await this.updateWalletBalances(wallet.id, {
          availableBalance: newAvailable.toFixed(2),
        });
      }
      
      await this.createAdminAuditLog({
        adminId: processedBy,
        action: "withdrawal_rejected",
        targetType: "withdrawal",
        targetId: id,
        details: { amount: withdrawal.amount, userId: withdrawal.userId, reason: notes },
      });
    }

    return updated;
  }

  async adminAdjustWallet(walletId: string, amount: number, type: "credit" | "debit", reason: string, adminId: string): Promise<WalletTransaction> {
    const walletData = await this.getWalletById(walletId);
    if (!walletData) throw new Error("Portefeuille non trouvé");

    const currentBalance = parseFloat(walletData.availableBalance);
    let newBalance: number;
    
    if (type === "credit") {
      newBalance = currentBalance + amount;
    } else {
      if (currentBalance < amount) throw new Error("Solde insuffisant");
      newBalance = currentBalance - amount;
    }

    await this.updateWalletBalances(walletId, {
      availableBalance: newBalance.toFixed(2),
    });

    const [transaction] = await db.insert(walletTransactions).values({
      walletId,
      type: type === "credit" ? "refund" : "fee",
      direction: type,
      amount: amount.toFixed(2),
      balanceAfter: newBalance.toFixed(2),
      status: "completed",
      description: `[Admin] ${reason}`,
      metadata: { adminId, reason },
    }).returning();

    await this.createAdminAuditLog({
      adminId,
      action: "wallet_adjustment",
      targetType: "wallet",
      targetId: walletId,
      details: { type, amount, reason, userId: walletData.userId },
    });

    return transaction;
  }

  async getWalletStats(): Promise<{ totalAvailable: number; totalPending: number; totalLocked: number; totalCashback: number; pendingWithdrawals: number; pendingWithdrawalsAmount: number; completedWithdrawalsThisMonth: number }> {
    const [walletTotals] = await db.select({
      totalAvailable: sql<string>`COALESCE(SUM(CAST(${wallets.availableBalance} AS NUMERIC)), 0)`,
      totalPending: sql<string>`COALESCE(SUM(CAST(${wallets.pendingBalance} AS NUMERIC)), 0)`,
      totalLocked: sql<string>`COALESCE(SUM(CAST(${wallets.lockedBalance} AS NUMERIC)), 0)`,
      totalCashback: sql<string>`COALESCE(SUM(CAST(${wallets.cashbackBalance} AS NUMERIC)), 0)`,
    }).from(wallets);

    const [pendingWithdrawalStats] = await db.select({
      count: sql<number>`count(*)`,
      amount: sql<string>`COALESCE(SUM(CAST(${withdrawalRequests.amount} AS NUMERIC)), 0)`,
    }).from(withdrawalRequests)
      .where(or(
        eq(withdrawalRequests.status, "pending"),
        eq(withdrawalRequests.status, "processing")
      ));

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [completedThisMonth] = await db.select({
      amount: sql<string>`COALESCE(SUM(CAST(${withdrawalRequests.amount} AS NUMERIC)), 0)`,
    }).from(withdrawalRequests)
      .where(and(
        eq(withdrawalRequests.status, "completed"),
        gte(withdrawalRequests.processedAt, startOfMonth)
      ));

    return {
      totalAvailable: parseFloat(walletTotals?.totalAvailable ?? "0"),
      totalPending: parseFloat(walletTotals?.totalPending ?? "0"),
      totalLocked: parseFloat(walletTotals?.totalLocked ?? "0"),
      totalCashback: parseFloat(walletTotals?.totalCashback ?? "0"),
      pendingWithdrawals: Number(pendingWithdrawalStats?.count ?? 0),
      pendingWithdrawalsAmount: parseFloat(pendingWithdrawalStats?.amount ?? "0"),
      completedWithdrawalsThisMonth: parseFloat(completedThisMonth?.amount ?? "0"),
    };
  }

  async createPushSubscription(subscription: InsertPushSubscription): Promise<PushSubscription> {
    const existing = await db.select().from(pushSubscriptions)
      .where(eq(pushSubscriptions.endpoint, subscription.endpoint))
      .limit(1);
    
    if (existing.length > 0) {
      const [updated] = await db.update(pushSubscriptions)
        .set({ 
          ...subscription, 
          isActive: true,
          updatedAt: new Date() 
        })
        .where(eq(pushSubscriptions.endpoint, subscription.endpoint))
        .returning();
      return updated;
    }

    const [created] = await db.insert(pushSubscriptions)
      .values(subscription)
      .returning();
    return created;
  }

  async getPushSubscriptionsByUser(userId: string): Promise<PushSubscription[]> {
    return db.select().from(pushSubscriptions)
      .where(and(
        eq(pushSubscriptions.userId, userId),
        eq(pushSubscriptions.isActive, true)
      ))
      .orderBy(desc(pushSubscriptions.createdAt));
  }

  async getPushSubscriptionByEndpoint(endpoint: string): Promise<PushSubscription | undefined> {
    const [subscription] = await db.select().from(pushSubscriptions)
      .where(eq(pushSubscriptions.endpoint, endpoint))
      .limit(1);
    return subscription;
  }

  async updatePushSubscription(id: string, updates: Partial<InsertPushSubscription>): Promise<PushSubscription | undefined> {
    const [updated] = await db.update(pushSubscriptions)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(pushSubscriptions.id, id))
      .returning();
    return updated;
  }

  async deletePushSubscription(id: string): Promise<boolean> {
    const result = await db.delete(pushSubscriptions)
      .where(eq(pushSubscriptions.id, id))
      .returning();
    return result.length > 0;
  }

  async deletePushSubscriptionByEndpoint(endpoint: string): Promise<boolean> {
    const result = await db.delete(pushSubscriptions)
      .where(eq(pushSubscriptions.endpoint, endpoint))
      .returning();
    return result.length > 0;
  }

  async deactivatePushSubscription(endpoint: string): Promise<boolean> {
    const result = await db.update(pushSubscriptions)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(pushSubscriptions.endpoint, endpoint))
      .returning();
    return result.length > 0;
  }
}

export const storage = new DatabaseStorage();
