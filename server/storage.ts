import { 
  type User, type InsertUser, type UpsertUser,
  type Listing, type InsertListing,
  type Transaction, type InsertTransaction,
  type Message, type InsertMessage,
  type Favorite, type InsertFavorite,
  type Dispute, type InsertDispute,
  type DisputeMessage, type InsertDisputeMessage,
  type TransactionStatusHistory, type InsertTransactionStatusHistory,
  type AdminAuditLog, type InsertAdminAuditLog,
  users, listings, transactions, messages, favorites, disputes, disputeMessages, transactionStatusHistory, adminAuditLog,
  type ListingStatus, type TransactionStatus, type DisputeStatus, type RefundType
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, desc, asc, ilike, gte, lte, inArray, sql } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByStripeAccountId(stripeAccountId: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserStripeAccount(userId: string, stripeAccountId: string): Promise<User | undefined>;
  updateStripeAccountStatus(stripeAccountId: string, isComplete: boolean): Promise<User | undefined>;
  
  getListings(filters?: {
    type?: string;
    destination?: string;
    minPrice?: number;
    maxPrice?: number;
    status?: ListingStatus;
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
  updateTransaction(id: string, updates: Partial<InsertTransaction>): Promise<Transaction | undefined>;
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

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined> {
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
  }): Promise<Listing[]> {
    let query = db.select().from(listings);
    
    const conditions = [];
    
    if (filters?.status) {
      conditions.push(eq(listings.status, filters.status));
    } else {
      conditions.push(eq(listings.status, "active"));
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

  async updateTransaction(id: string, updates: Partial<InsertTransaction>): Promise<Transaction | undefined> {
    const [transaction] = await db.update(transactions).set(updates).where(eq(transactions.id, id)).returning();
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
}

export const storage = new DatabaseStorage();
