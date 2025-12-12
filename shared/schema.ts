import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, decimal, boolean, jsonb, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").unique(),
  name: text("name"),
  avatarUrl: text("avatar_url"),
  phone: text("phone"),
  country: text("country"),
  isAdmin: boolean("is_admin").default(false),
  stripeAccountId: text("stripe_account_id"),
  stripeAccountComplete: boolean("stripe_account_complete").default(false),
  stripeOnboardingStartedAt: timestamp("stripe_onboarding_started_at"),
  stripeOnboardingCompletedAt: timestamp("stripe_onboarding_completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  isAdmin: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;

export const listingTypes = ["flight", "hotel", "activity"] as const;
export type ListingType = (typeof listingTypes)[number];

export const listingStatuses = ["active", "pending", "sold", "expired", "cancelled"] as const;
export type ListingStatus = (typeof listingStatuses)[number];

export const listings = pgTable("listings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sellerId: varchar("seller_id").notNull().references(() => users.id),
  type: text("type").notNull().$type<ListingType>(),
  title: text("title").notNull(),
  description: text("description"),
  destination: text("destination").notNull(),
  travelDate: text("travel_date").notNull(),
  originalPrice: decimal("original_price", { precision: 10, scale: 2 }).notNull(),
  sellingPrice: decimal("selling_price", { precision: 10, scale: 2 }).notNull(),
  imageUrl: text("image_url"),
  status: text("status").notNull().$type<ListingStatus>().default("active"),
  details: text("details"),
  documentUrl: text("document_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertListingSchema = createInsertSchema(listings).omit({
  id: true,
  createdAt: true,
  status: true,
}).extend({
  originalPrice: z.string().or(z.number()),
  sellingPrice: z.string().or(z.number()),
});

export type InsertListing = z.infer<typeof insertListingSchema>;
export type Listing = typeof listings.$inferSelect;

export const transactionStatuses = [
  "pending",           // Paiement en cours
  "escrowed",          // Fonds séquestrés (paiement confirmé)
  "transfer_declared", // Vendeur a déclaré le transfert
  "receipt_confirmed", // Acheteur a confirmé réception
  "validated",         // Legacy: mapped to transfer_declared
  "completed",         // Transaction finalisée, fonds libérés
  "disputed",          // Litige en cours
  "cancelled",         // Annulé
  "refunded"           // Remboursé
] as const;
export type TransactionStatus = (typeof transactionStatuses)[number];

export const transactions = pgTable("transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  listingId: varchar("listing_id").notNull().references(() => listings.id),
  buyerId: varchar("buyer_id").notNull().references(() => users.id),
  sellerId: varchar("seller_id").notNull().references(() => users.id),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  buyerFee: decimal("buyer_fee", { precision: 10, scale: 2 }).notNull(),
  sellerFee: decimal("seller_fee", { precision: 10, scale: 2 }).notNull(),
  platformFee: decimal("platform_fee", { precision: 10, scale: 2 }).notNull(),
  sellerAmount: decimal("seller_amount", { precision: 10, scale: 2 }).notNull(),
  status: text("status").notNull().$type<TransactionStatus>().default("pending"),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  stripeTransferGroup: text("stripe_transfer_group"),
  stripeTransferId: text("stripe_transfer_id"),
  transferDocumentUrl: text("transfer_document_url"),
  escrowedAt: timestamp("escrowed_at"),
  validatedAt: timestamp("validated_at"),
  transferDeclaredAt: timestamp("transfer_declared_at"),
  transferNotes: text("transfer_notes"),
  receiptConfirmedAt: timestamp("receipt_confirmed_at"),
  buyerRating: text("buyer_rating"),
  buyerComment: text("buyer_comment"),
  releaseError: text("release_error"),
  releaseAttemptedAt: timestamp("release_attempted_at"),
  fundsReleasedAt: timestamp("funds_released_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

export const disputeStatuses = [
  "open",               // Nouveau litige
  "investigating",      // En cours d'investigation
  "awaiting_info",      // En attente d'informations
  "resolved_buyer",     // Résolu en faveur de l'acheteur
  "resolved_seller",    // Résolu en faveur du vendeur
  "resolved_partial",   // Résolution partielle
  "closed"              // Fermé
] as const;
export type DisputeStatus = (typeof disputeStatuses)[number];

export const refundTypes = ["full", "partial", "seller_fee", "none"] as const;
export type RefundType = (typeof refundTypes)[number];

export const disputes = pgTable("disputes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  transactionId: varchar("transaction_id").notNull().references(() => transactions.id),
  initiatorId: varchar("initiator_id").notNull().references(() => users.id),
  reason: text("reason").notNull(),
  description: text("description"),
  status: text("status").notNull().$type<DisputeStatus>().default("open"),
  resolution: text("resolution"),
  resolvedBy: varchar("resolved_by").references(() => users.id),
  refundType: text("refund_type").$type<RefundType>(),
  refundAmount: decimal("refund_amount", { precision: 10, scale: 2 }),
  stripeRefundId: text("stripe_refund_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  resolvedAt: timestamp("resolved_at"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertDisputeSchema = createInsertSchema(disputes).omit({
  id: true,
  createdAt: true,
  resolvedAt: true,
  updatedAt: true,
  status: true,
  resolution: true,
  resolvedBy: true,
  refundType: true,
  refundAmount: true,
  stripeRefundId: true,
});

export type InsertDispute = z.infer<typeof insertDisputeSchema>;
export type Dispute = typeof disputes.$inferSelect;

// Dispute Messages for admin communication
export const disputeMessages = pgTable("dispute_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  disputeId: varchar("dispute_id").notNull().references(() => disputes.id),
  senderId: varchar("sender_id").notNull().references(() => users.id),
  message: text("message").notNull(),
  attachments: jsonb("attachments"),
  isAdminMessage: boolean("is_admin_message").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertDisputeMessageSchema = createInsertSchema(disputeMessages).omit({
  id: true,
  createdAt: true,
});

export type InsertDisputeMessage = z.infer<typeof insertDisputeMessageSchema>;
export type DisputeMessage = typeof disputeMessages.$inferSelect;

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  createdAt: true,
  completedAt: true,
  status: true,
  escrowedAt: true,
  validatedAt: true,
  transferDeclaredAt: true,
  receiptConfirmedAt: true,
  fundsReleasedAt: true,
  releaseAttemptedAt: true,
  stripeTransferId: true,
});

export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Transaction = typeof transactions.$inferSelect;

export const transactionStatusHistory = pgTable("transaction_status_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  transactionId: varchar("transaction_id").notNull().references(() => transactions.id),
  fromStatus: text("from_status"),
  toStatus: text("to_status").notNull(),
  changedBy: varchar("changed_by").references(() => users.id),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertTransactionStatusHistorySchema = createInsertSchema(transactionStatusHistory).omit({
  id: true,
  createdAt: true,
});

export type InsertTransactionStatusHistory = z.infer<typeof insertTransactionStatusHistorySchema>;
export type TransactionStatusHistory = typeof transactionStatusHistory.$inferSelect;

export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  senderId: varchar("sender_id").notNull().references(() => users.id),
  receiverId: varchar("receiver_id").notNull().references(() => users.id),
  listingId: varchar("listing_id").references(() => listings.id),
  content: text("content").notNull(),
  isRead: boolean("is_read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
  isRead: true,
});

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;

export const favorites = pgTable("favorites", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  listingId: varchar("listing_id").notNull().references(() => listings.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertFavoriteSchema = createInsertSchema(favorites).omit({
  id: true,
  createdAt: true,
});

export type InsertFavorite = z.infer<typeof insertFavoriteSchema>;
export type Favorite = typeof favorites.$inferSelect;

// Admin Audit Log for tracking all admin actions
export const adminAuditLog = pgTable("admin_audit_log", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  adminId: varchar("admin_id").notNull().references(() => users.id),
  action: text("action").notNull(),
  targetType: text("target_type").notNull(), // 'dispute', 'transaction', 'user', etc.
  targetId: varchar("target_id"),
  details: jsonb("details"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAdminAuditLogSchema = createInsertSchema(adminAuditLog).omit({
  id: true,
  createdAt: true,
});

export type InsertAdminAuditLog = z.infer<typeof insertAdminAuditLogSchema>;
export type AdminAuditLog = typeof adminAuditLog.$inferSelect;
