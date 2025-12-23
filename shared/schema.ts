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

// User roles for admin system
export const userRoles = ["user", "moderator", "super_admin"] as const;
export type UserRole = (typeof userRoles)[number];

// KYC verification statuses
export const kycStatuses = ["not_started", "pending", "verified", "rejected"] as const;
export type KycStatus = (typeof kycStatuses)[number];

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").unique(),
  name: text("name"),
  avatarUrl: text("avatar_url"),
  phone: text("phone"),
  address: text("address"),
  postalCode: text("postal_code"),
  city: text("city"),
  country: text("country"),
  isAdmin: boolean("is_admin").default(false),
  role: text("role").$type<UserRole>().default("user"),
  isBanned: boolean("is_banned").default(false),
  bannedAt: timestamp("banned_at"),
  banReason: text("ban_reason"),
  bannedBy: varchar("banned_by"),
  // KYC fields
  kycStatus: text("kyc_status").$type<KycStatus>().default("not_started"),
  kycSubmittedAt: timestamp("kyc_submitted_at"),
  kycVerifiedAt: timestamp("kyc_verified_at"),
  kycVerifiedBy: varchar("kyc_verified_by"),
  kycRejectionReason: text("kyc_rejection_reason"),
  isProfessionalSeller: boolean("is_professional_seller").default(false),
  tvaNumber: text("tva_number"),
  tvaCountry: text("tva_country"),
  tvaVerified: boolean("tva_verified").default(false),
  tvaVerifiedAt: timestamp("tva_verified_at"),
  companyName: text("company_name"),
  siret: text("siret"),
  legalStatus: text("legal_status"),
  bankDetailsEncrypted: text("bank_details_encrypted"),
  bankAccountHolder: text("bank_account_holder"),
  bankCountry: text("bank_country"),
  bankVerified: boolean("bank_verified").default(false),
  stripeAccountId: text("stripe_account_id"),
  stripeAccountComplete: boolean("stripe_account_complete").default(false),
  stripeOnboardingStartedAt: timestamp("stripe_onboarding_started_at"),
  stripeOnboardingCompletedAt: timestamp("stripe_onboarding_completed_at"),
  averageRating: decimal("average_rating", { precision: 3, scale: 2 }),
  reviewCount: text("review_count").default("0"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  isAdmin: true,
  role: true,
  isBanned: true,
  bannedAt: true,
  banReason: true,
  bannedBy: true,
  createdAt: true,
  updatedAt: true,
  tvaVerified: true,
  tvaVerifiedAt: true,
  bankVerified: true,
  bankDetailsEncrypted: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;

export const updateProfileSchema = z.object({
  name: z.string().min(1).optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  postalCode: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  avatarUrl: z.string().optional(),
});

export type UpdateProfile = z.infer<typeof updateProfileSchema>;

export const bankDetailsSchema = z.object({
  iban: z.string().min(14).max(34),
  bic: z.string().min(8).max(11).optional(),
  accountHolder: z.string().min(1),
  bankCountry: z.string().length(2),
});

export type BankDetails = z.infer<typeof bankDetailsSchema>;

export const professionalStatusSchema = z.object({
  isProfessionalSeller: z.boolean(),
  companyName: z.string().optional(),
  siret: z.string().optional(),
  legalStatus: z.string().optional(),
  tvaNumber: z.string().optional(),
  tvaCountry: z.string().length(2).optional(),
});

export type ProfessionalStatus = z.infer<typeof professionalStatusSchema>;

export const listingTypes = ["flight", "hotel", "activity"] as const;
export type ListingType = (typeof listingTypes)[number];

export const listingStatuses = ["active", "pending", "sold", "expired", "cancelled", "archived"] as const;
export type ListingStatus = (typeof listingStatuses)[number];

// Moderation status for admin review workflow
export const moderationStatuses = ["pending_review", "approved", "rejected", "suspended"] as const;
export type ModerationStatus = (typeof moderationStatuses)[number];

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
  moderationStatus: text("moderation_status").$type<ModerationStatus>().default("pending_review"),
  rejectionReason: text("rejection_reason"),
  moderatedBy: varchar("moderated_by").references(() => users.id),
  moderatedAt: timestamp("moderated_at"),
  details: text("details"),
  documentUrl: text("document_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertListingSchema = createInsertSchema(listings).omit({
  id: true,
  createdAt: true,
  status: true,
  moderationStatus: true,
  rejectionReason: true,
  moderatedBy: true,
  moderatedAt: true,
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

export const updateTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  createdAt: true,
}).partial();

export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type UpdateTransaction = z.infer<typeof updateTransactionSchema>;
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

// Document types for listing verification
export const documentTypes = [
  "reservation_confirmation",
  "booking_reference",
  "invoice",
  "identity_proof",
  "other"
] as const;
export type DocumentType = (typeof documentTypes)[number];

export const documentStatuses = [
  "pending_verification",
  "verified",
  "rejected"
] as const;
export type DocumentStatus = (typeof documentStatuses)[number];

// Listing Documents for verification workflow
export const listingDocuments = pgTable("listing_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  listingId: varchar("listing_id").notNull().references(() => listings.id),
  documentType: text("document_type").notNull().$type<DocumentType>().default("reservation_confirmation"),
  filename: text("filename").notNull(),
  originalName: text("original_name").notNull(),
  filePath: text("file_path").notNull(),
  fileSize: text("file_size"),
  mimeType: text("mime_type"),
  description: text("description"),
  status: text("status").notNull().$type<DocumentStatus>().default("pending_verification"),
  uploadedBy: varchar("uploaded_by").notNull().references(() => users.id),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
  verifiedAt: timestamp("verified_at"),
  verifiedBy: varchar("verified_by").references(() => users.id),
  verificationNotes: text("verification_notes"),
});

export const insertListingDocumentSchema = createInsertSchema(listingDocuments).omit({
  id: true,
  uploadedAt: true,
  verifiedAt: true,
  verifiedBy: true,
  verificationNotes: true,
  status: true,
});

export type InsertListingDocument = z.infer<typeof insertListingDocumentSchema>;
export type ListingDocument = typeof listingDocuments.$inferSelect;

// Reviews system - separate from transaction buyerRating for full functionality
export const reviews = pgTable("reviews", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  transactionId: varchar("transaction_id").notNull().references(() => transactions.id),
  reviewerId: varchar("reviewer_id").notNull().references(() => users.id),
  revieweeId: varchar("reviewee_id").notNull().references(() => users.id),
  rating: text("rating").notNull(), // 1-5
  comment: text("comment"),
  reply: text("reply"),
  replyAt: timestamp("reply_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertReviewSchema = createInsertSchema(reviews).omit({
  id: true,
  createdAt: true,
  reply: true,
  replyAt: true,
});

export type InsertReview = z.infer<typeof insertReviewSchema>;
export type Review = typeof reviews.$inferSelect;

// Review Reports for flagging abusive reviews
export const reviewReportReasons = [
  "inappropriate_content",
  "false_information",
  "harassment",
  "spam",
  "other"
] as const;
export type ReviewReportReason = (typeof reviewReportReasons)[number];

export const reviewReports = pgTable("review_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  reviewId: varchar("review_id").notNull().references(() => reviews.id),
  reportedBy: varchar("reported_by").notNull().references(() => users.id),
  reason: text("reason").notNull().$type<ReviewReportReason>(),
  details: text("details"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertReviewReportSchema = createInsertSchema(reviewReports).omit({
  id: true,
  createdAt: true,
});

export type InsertReviewReport = z.infer<typeof insertReviewReportSchema>;
export type ReviewReport = typeof reviewReports.$inferSelect;

// Notifications system
export const notificationTypes = [
  "new_message",
  "document_verified",
  "document_rejected",
  "new_review",
  "transaction_update",
  "dispute_update",
  "listing_archived"
] as const;
export type NotificationType = (typeof notificationTypes)[number];

export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  type: text("type").notNull().$type<NotificationType>(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  actionUrl: text("action_url"),
  isRead: boolean("is_read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
  isRead: true,
});

export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;

// User Activity Tracking for AI recommendations
export const userActivityTypes = [
  "listing_view",
  "listing_favorite",
  "listing_search",
  "listing_purchase",
  "listing_create"
] as const;
export type UserActivityType = (typeof userActivityTypes)[number];

export const userActivities = pgTable("user_activities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  activityType: text("activity_type").notNull().$type<UserActivityType>(),
  listingId: varchar("listing_id").references(() => listings.id),
  listingType: text("listing_type").$type<ListingType>(),
  destination: text("destination"),
  searchQuery: text("search_query"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserActivitySchema = createInsertSchema(userActivities).omit({
  id: true,
  createdAt: true,
});

export type InsertUserActivity = z.infer<typeof insertUserActivitySchema>;
export type UserActivity = typeof userActivities.$inferSelect;

// AI Recommendations Cache
export const aiRecommendations = pgTable("ai_recommendations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  listingIds: text("listing_ids").array().notNull(),
  reasoning: text("reasoning"),
  generatedAt: timestamp("generated_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at").notNull(),
});

export const insertAiRecommendationSchema = createInsertSchema(aiRecommendations).omit({
  id: true,
  generatedAt: true,
});

export type InsertAiRecommendation = z.infer<typeof insertAiRecommendationSchema>;
export type AiRecommendation = typeof aiRecommendations.$inferSelect;

// KYC Document types
export const kycDocumentTypes = ["id_front", "id_back", "selfie_with_id", "proof_of_address"] as const;
export type KycDocumentType = (typeof kycDocumentTypes)[number];

export const kycDocuments = pgTable("kyc_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  documentType: text("document_type").notNull().$type<KycDocumentType>(),
  fileUrl: text("file_url").notNull(),
  fileName: text("file_name").notNull(),
  fileSize: text("file_size"),
  mimeType: text("mime_type"),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
});

export const insertKycDocumentSchema = createInsertSchema(kycDocuments).omit({
  id: true,
  uploadedAt: true,
});

export type InsertKycDocument = z.infer<typeof insertKycDocumentSchema>;
export type KycDocument = typeof kycDocuments.$inferSelect;

// Wallet system for internal payments
export const wallets = pgTable("wallets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id).unique(),
  pendingBalance: decimal("pending_balance", { precision: 10, scale: 2 }).default("0").notNull(),
  availableBalance: decimal("available_balance", { precision: 10, scale: 2 }).default("0").notNull(),
  lockedBalance: decimal("locked_balance", { precision: 10, scale: 2 }).default("0").notNull(),
  cashbackBalance: decimal("cashback_balance", { precision: 10, scale: 2 }).default("0").notNull(),
  currency: text("currency").default("EUR").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertWalletSchema = createInsertSchema(wallets).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertWallet = z.infer<typeof insertWalletSchema>;
export type Wallet = typeof wallets.$inferSelect;

// Wallet transaction types
export const walletTransactionTypes = [
  "sale",           // Vente - crédit depuis une transaction
  "cashback",       // Cashback reçu
  "withdrawal",     // Retrait vers compte bancaire
  "refund",         // Remboursement reçu
  "purchase",       // Achat effectué avec le wallet
  "fee",            // Frais prélevés
  "release",        // Libération de fonds en attente vers disponible
  "lock",           // Blocage de fonds (litige)
  "unlock",         // Déblocage de fonds
] as const;
export type WalletTransactionType = (typeof walletTransactionTypes)[number];

export const walletTransactionDirections = ["credit", "debit"] as const;
export type WalletTransactionDirection = (typeof walletTransactionDirections)[number];

export const walletTransactionStatuses = ["pending", "completed", "failed", "cancelled"] as const;
export type WalletTransactionStatus = (typeof walletTransactionStatuses)[number];

export const walletTransactions = pgTable("wallet_transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  walletId: varchar("wallet_id").notNull().references(() => wallets.id),
  type: text("type").notNull().$type<WalletTransactionType>(),
  direction: text("direction").notNull().$type<WalletTransactionDirection>(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  balanceAfter: decimal("balance_after", { precision: 10, scale: 2 }),
  status: text("status").notNull().$type<WalletTransactionStatus>().default("completed"),
  referenceId: varchar("reference_id"),
  referenceType: text("reference_type"),
  description: text("description"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertWalletTransactionSchema = createInsertSchema(walletTransactions).omit({
  id: true,
  createdAt: true,
});

export type InsertWalletTransaction = z.infer<typeof insertWalletTransactionSchema>;
export type WalletTransaction = typeof walletTransactions.$inferSelect;

// Withdrawal requests for tracking bank transfers
export const withdrawalStatuses = ["pending", "processing", "completed", "failed", "cancelled"] as const;
export type WithdrawalStatus = (typeof withdrawalStatuses)[number];

export const withdrawalRequests = pgTable("withdrawal_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  walletId: varchar("wallet_id").notNull().references(() => wallets.id),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").default("EUR").notNull(),
  status: text("status").notNull().$type<WithdrawalStatus>().default("pending"),
  bankAccountHolder: text("bank_account_holder"),
  bankIban: text("bank_iban"),
  bankBic: text("bank_bic"),
  bankCountry: text("bank_country"),
  kycRequired: boolean("kyc_required").default(false).notNull(),
  kycVerifiedAt: timestamp("kyc_verified_at"),
  processedAt: timestamp("processed_at"),
  processedBy: varchar("processed_by").references(() => users.id),
  failureReason: text("failure_reason"),
  stripePayoutId: text("stripe_payout_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertWithdrawalRequestSchema = createInsertSchema(withdrawalRequests).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  processedAt: true,
  processedBy: true,
  stripePayoutId: true,
  status: true,
});

export type InsertWithdrawalRequest = z.infer<typeof insertWithdrawalRequestSchema>;
export type WithdrawalRequest = typeof withdrawalRequests.$inferSelect;

// KYC threshold constant
export const KYC_WITHDRAWAL_THRESHOLD = 500;

// Push notification subscriptions for mobile/web
export const pushSubscriptions = pgTable("push_subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  endpoint: text("endpoint").notNull(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  userAgent: text("user_agent"),
  platform: text("platform"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertPushSubscriptionSchema = createInsertSchema(pushSubscriptions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPushSubscription = z.infer<typeof insertPushSubscriptionSchema>;
export type PushSubscription = typeof pushSubscriptions.$inferSelect;
