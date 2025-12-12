# TROKANDA - Travel Marketplace

## Overview

TROKANDA is a B2C travel marketplace that allows users to resell or buy unused travel bookings including flight tickets, hotel nights, and activities. The platform's tagline is "Ton voyage ne se perd jamais" (Your trip is never lost). The business model includes a 20% platform commission plus 5% buyer fee and 5% seller fee on transactions.

Key features include:
- User authentication via Replit OpenID Connect
- Listing creation for flights, hotels, and activities with document upload
- Search and filtering by type, destination, and price
- Secure payment processing via Stripe with escrow-style transactions
- Internal messaging between buyers and sellers
- User dashboard with transaction history and statistics

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight router)
- **State Management**: TanStack React Query for server state
- **Styling**: Tailwind CSS with shadcn/ui component library (New York style)
- **Build Tool**: Vite with custom plugins for Replit integration
- **Fonts**: Poppins (body text), Bebas Neue (headlines - uppercase display) via Google Fonts

The frontend follows a component-based architecture with:
- Page components in `client/src/pages/`
- Reusable components in `client/src/components/`
- UI primitives from shadcn/ui in `client/src/components/ui/`
- Custom hooks in `client/src/hooks/`

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript with ESM modules
- **API Style**: REST endpoints under `/api/`
- **Authentication**: Replit OpenID Connect with Passport.js
- **Session Management**: express-session with PostgreSQL store (connect-pg-simple)

The server is organized as:
- `server/index.ts` - Application entry point and middleware setup
- `server/routes.ts` - API route definitions
- `server/storage.ts` - Data access layer interface
- `server/db.ts` - Database connection (Drizzle ORM with PostgreSQL)

### Data Storage
- **Database**: PostgreSQL via Drizzle ORM
- **Schema Location**: `shared/schema.ts` (shared between client and server)
- **Migrations**: Drizzle Kit with output to `./migrations`

Core entities:
- `users` - User profiles with Replit auth integration
- `listings` - Travel items for sale (flights, hotels, activities)
- `transactions` - Purchase records with status tracking
- `messages` - Internal messaging between users
- `favorites` - User saved listings
- `sessions` - Express session storage

### Payment Processing
- **Provider**: Stripe with Replit connector integration
- **Features**: Payment intents, webhook handling, escrow-style flow
- **Fee Calculation**: Platform fee (20%) + seller fee (5%) + buyer fee (5%)

### Build System
- **Development**: Vite dev server with HMR
- **Production**: esbuild bundles server, Vite builds client
- **Output**: `dist/` directory with `index.cjs` (server) and `public/` (client assets)

## External Dependencies

### Third-Party Services
- **Stripe**: Payment processing via Replit connector (`stripe-replit-sync`)
- **Replit Auth**: OpenID Connect authentication (`openid-client`)
- **PostgreSQL**: Database (provisioned via Replit, connection via `DATABASE_URL`)

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit` - Database ORM and migrations
- `@tanstack/react-query` - Server state management
- `express` / `express-session` - Web server and sessions
- `passport` / `passport-local` - Authentication middleware
- `zod` / `drizzle-zod` - Schema validation
- `wouter` - Client-side routing
- Full shadcn/ui component suite via Radix UI primitives

### Environment Variables Required
- `DATABASE_URL` - PostgreSQL connection string
- `SESSION_SECRET` - Express session encryption key
- `ISSUER_URL` - Replit OIDC issuer (defaults to https://replit.com/oidc)
- `REPL_ID` - Replit environment identifier
- Stripe credentials via Replit connector system

## Recent Changes

### December 2024 - Purchase Flow Implementation
- **Checkout Page** (`/checkout/:id`): Full Stripe Elements integration with order summary, fee breakdown, and secure payment form
- **Payment Flow**: Listing detail page now redirects to dedicated checkout page instead of inline dialog
- **Error Handling**: Robust try/catch around payment confirmation with user feedback via toasts
- **Fee Display**: Clear breakdown of selling price (5% buyer fee) and total amount

### December 2024 - Frontend-Backend Integration Complete
- **FeaturedListings**: Now fetches real listings from `/api/listings` with status=active filter
- **DashboardStats**: Fetches user statistics from `/api/dashboard/stats` (active listings, sales, purchases, pending)
- **Dashboard Page**: Full integration with:
  - `/api/my-listings` for seller's listings
  - `/api/transactions` for transaction history
  - `/api/conversations` for message threads
  - `/api/favorites` for saved listings
- **MessageThread**: Real-time messaging with `/api/messages/:userId` and 5-second polling
- **CreateListingForm**: Multi-step form that submits to `/api/listings` with validation
- **ListingCard/TransactionCard**: Updated TypeScript types to support new status fields

### December 2024 - Transaction Management System
- **Transaction Detail Page** (`/transaction/:id`): Complete workflow visualization with role-based actions
- **Document Upload/Download**: Sellers can upload transfer documents in pending/escrowed status, buyers can download them
- **Dispute System**: Either party can open disputes with reason and description
- **Enhanced Transaction Workflow**: pending → escrowed (payment confirmed) → transfer_declared (seller declares) → receipt_confirmed (buyer confirms with rating) → completed (funds released automatically)
- **Status History Audit Trail**: Every status transition is logged in transactionStatusHistory table with timestamp, actor, and notes
- **Automatic Fund Release**: Funds are released to seller's Stripe Connect account when buyer confirms receipt
- **Buyer Rating System**: Buyers can rate transactions 1-5 stars with optional comments

### API Routes Available
- `GET /api/listings` - Public listings with filters (type, destination, price range, status)
- `GET /api/listings/:id` - Single listing with seller info
- `POST /api/listings` - Create listing (auth required)
- `PATCH /api/listings/:id` - Update listing (owner only)
- `DELETE /api/listings/:id` - Delete listing (owner only)
- `GET /api/my-listings` - User's own listings (auth required)
- `GET /api/users/:id` - Public user profile
- `GET /api/transactions` - User's transactions (auth required)
- `GET /api/transactions/:id` - Transaction details with full info (auth required)
- `POST /api/transactions/:id/declare-transfer` - Seller declares transfer with optional notes (seller only, from escrowed/pending)
- `POST /api/transactions/:id/confirm-receipt` - Buyer confirms receipt with rating (buyer only, from transfer_declared)
- `GET /api/transactions/:id/status-history` - Get full status history audit trail
- `POST /api/transactions/:id/upload-document` - Upload transfer document (seller only)
- `GET /api/transactions/:id/document/:filename` - Download transfer document
- `POST /api/transactions/:id/dispute` - Create dispute (either party)
- `GET /api/transactions/:id/dispute` - Get dispute details
- `GET /api/messages/:userId` - Messages between users (auth required)
- `POST /api/messages` - Send message (auth required)
- `GET /api/conversations` - List conversations (auth required)
- `GET /api/favorites` - User's favorites (auth required)
- `POST /api/favorites/:listingId` - Add favorite (auth required)
- `DELETE /api/favorites/:listingId` - Remove favorite (auth required)
- `GET /api/dashboard/stats` - Dashboard statistics (auth required)
- `POST /api/checkout/create-payment-intent` - Initiate Stripe payment
- `POST /api/checkout/create-connect-payment-intent` - Initiate Stripe Connect payment (with seller payout)
- `POST /api/checkout/confirm` - Confirm payment
- `POST /api/stripe/create-connect-account` - Create seller's Stripe Express account
- `POST /api/stripe/create-account-link` - Generate seller onboarding URL
- `GET /api/stripe/account-status` - Check seller's Stripe account status

### December 2024 - Stripe Connect Integration
- **Seller Onboarding**: Sellers can configure Stripe Express accounts via Dashboard > Settings
- **Schema Updates**: Added stripeAccountId, stripeAccountComplete, stripeOnboardingStartedAt/CompletedAt to users table
- **Transaction Escrow**: Added stripeTransferGroup, stripeTransferId, sellerAmount, fundsReleasedAt, escrowedAt to transactions
- **Destination Charges**: Payment intents now use Stripe Connect destination charges with application fees
- **Webhook Handlers**: account.updated, transfer.created, transfer.reversed events are handled
- **Escrow Flow**: Funds are held until buyer confirms, then transferred to seller's Connect account
- **Fee Structure**: Platform (20%) + seller (5%) + buyer (5%) = 30% total commission

### December 2024 - Admin Dispute Management System
- **Admin Authentication**: Added isAdmin field to users table with security hardening (excluded from public insert schema)
- **Admin Disputes Page** (`/admin/disputes`): Dashboard with statistics, dispute list with filtering, and resolution workflow
- **Dispute Statuses**: open → investigating → awaiting_info → resolved_buyer/resolved_seller/resolved_partial → closed
- **Refund Processing**: Integrated Stripe refund API with support for full, partial, seller_fee, and no refund options
- **Dispute Messages**: Admin can communicate with parties via dispute_messages table
- **Resolution Workflow**: Complete audit trail with status history, transaction updates, and automatic fund handling
- **Dashboard Integration**: Admin users see admin section in Dashboard > Settings with link to dispute management
- **Admin API Routes**:
  - `GET /api/admin/check` - Check if current user is admin
  - `GET /api/admin/disputes` - List disputes with filters, pagination, and hoursOpen calculation
  - `GET /api/admin/disputes/stats?period=30` - Enhanced stats with period filtering, byReason breakdown, timeline data
  - `GET /api/admin/disputes/:id` - Full dispute details with transaction, users, messages, history
  - `POST /api/admin/disputes/:id/messages` - Add admin message to dispute (with audit log)
  - `PATCH /api/admin/disputes/:id/status` - Update dispute status (with audit log)
  - `POST /api/admin/disputes/:id/resolve` - Resolve dispute with optional refund (with audit log)

### December 2024 - A3 Advanced Dispute Analytics
- **Enhanced Stats API**: Period parameter (default 30 days), byReason breakdown, timeline data for trends
- **Resolution Metrics**: Breakdown by resolved_buyer, resolved_seller, resolved_partial
- **Urgency Indicators**: Badges based on hours open (Critique > 72h, Urgent > 48h, Prioritaire > 24h)
- **Admin Audit Logging**: All admin actions logged to admin_audit_log table with adminId, action, targetType, targetId, details, ipAddress, userAgent
- **Frontend Enhancements**: Enhanced stats cards, reason breakdown display, urgency badges on dispute list

### December 2024 - Document Verification, Reviews & Notifications System
- **Listing Documents** (`listing_documents` table): Complete document upload/verification workflow for listings
  - Document types: electronic_ticket, reservation_confirmation, receipt, identity_document, other
  - Verification statuses: pending_verification → verified/rejected
  - Admin verification workflow with notes and notifications
- **Review System** (`reviews` table): Post-transaction rating system with seller/buyer reviews
  - 1-5 star ratings with optional comments
  - Reply functionality for reviewees
  - User rating aggregation (averageRating, reviewCount)
  - Review reporting system for abuse/spam
- **Notifications** (`notifications` table): Real-time user notification system
  - Types: new_message, document_verified, document_rejected, new_review, transaction_update, dispute_update
  - NotificationBell component with unread count badge
  - Mark as read functionality
- **Enhanced Messaging**: Unread message counts and conversation enrichment
- **Frontend Components**:
  - DocumentUploader: File upload with type selection and verification status display
  - ReviewList: Rating statistics with breakdown, user reviews with replies
  - ReviewForm: Star rating input with comment field for post-transaction reviews
  - NotificationBell: Dropdown notification panel with real-time polling
- **New API Routes**:
  - `GET /api/listings/:id/documents` - Get listing documents (owner/buyer access)
  - `POST /api/listings/:id/documents` - Upload document (owner only, multipart form)
  - `DELETE /api/documents/:id` - Delete document (owner only)
  - `GET /api/admin/documents/pending` - List pending documents for verification
  - `PATCH /api/admin/documents/:id/verify` - Verify/reject document with notes
  - `GET /api/transactions/:id/can-review` - Check if user can review transaction
  - `POST /api/reviews` - Create review for transaction
  - `GET /api/users/:id/reviews` - Get user reviews with stats
  - `POST /api/reviews/:id/reply` - Reply to a review
  - `POST /api/reviews/:id/report` - Report abusive review
  - `GET /api/notifications` - Get user notifications with unread count
  - `POST /api/notifications/:id/read` - Mark notification as read
  - `GET /api/notifications/unread-count` - Get unread notification count
  - `GET /api/conversations/enhanced` - Conversations with unread counts
  - `GET /api/messages/unread-count` - Total unread messages count