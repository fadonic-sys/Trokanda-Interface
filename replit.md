# TROKANDA - Travel Marketplace

## Overview
TROKANDA is a B2C travel marketplace where users can buy and resell unused travel bookings like flights, hotel nights, and activities. The platform uses two taglines based on theme: in dark mode "Ta réservation mérite mieux que la poubelle. Ne la gâche pas, Trok-la !" and in light mode "Parce que payer pour rien, c'est du gâchis. Libère ta réservation !" and employs a business model that includes a 20% platform commission + 5% seller fee (seller receives 75%), and a 5% buyer fee on transactions (total platform margin: 30%). Key capabilities include user authentication, listing creation with document uploads, search and filtering functionalities, secure Stripe-powered payments with escrow, internal messaging, and a user dashboard for managing transactions and statistics. The project aims to provide a seamless and secure environment for travel booking exchanges.

## User Preferences
Preferred communication style: Simple, everyday language.

## Reference Documents
- **`docs/patterns.md`**: Comprehensive patterns and coding conventions (design system, React patterns, backend conventions, anti-patterns to avoid). MUST be consulted for all modifications.
- **`design_guidelines.md`**: Detailed visual design system (colors, typography, spacing, components).

## System Architecture

### Frontend
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter
- **State Management**: TanStack React Query
- **Styling**: Tailwind CSS with shadcn/ui (New York style)
- **Build Tool**: Vite
- **Fonts**: Inter (primary font for all text)
- **UI/UX**: Ocean Teal primary, Golden Sunset accent, Warm Ivory background. Features consistent section styling, optimized animations, and enhanced accessibility. Includes a NotificationBell component and an avatar dropdown in the header.

### Backend
- **Runtime**: Node.js with Express
- **Language**: TypeScript (ESM modules)
- **API Style**: RESTful endpoints (`/api/`)
- **Authentication**: Replit OpenID Connect with Passport.js
- **Session Management**: `express-session` with PostgreSQL store

### Data Storage
- **Database**: Supabase PostgreSQL (eu-central-1 region) via Drizzle ORM
- **Schema**: Shared between client and server (`shared/schema.ts`)
- **Key Entities**: `users`, `listings`, `transactions`, `messages`, `favorites`, `sessions`, `listing_documents`, `reviews`, `notifications`, `admin_audit_log`, `wallets`, `wallet_transactions`, `withdrawal_requests`, `push_subscriptions`.
- **File Storage**: Supabase Storage for persistent image storage. Images are stored in the `uploads` bucket and served via public URLs (`https://bkrabcixpdvvgpdnnwap.supabase.co/storage/v1/object/public/uploads/...`).

### Payment Processing
- **Provider**: Stripe (via Replit connector) + Internal Wallet System
- **Features**: Payment intents, webhooks, escrow-style transactions. Seller payments now go to internal TROKANDA wallet instead of Stripe Connect.
- **Fee Structure**: 20% platform, 5% buyer, 5% seller. Sellers receive 75% of listing price in their wallet.
- **Wallet System**: Internal wallet with 4 balance types (pending, available, locked, cashback). Sellers can withdraw to bank account via IBAN.
- **KYC Policy**: Conditional verification - selling requires no KYC, but withdrawals of 500€ or more require identity verification.

### Core Features
- **Listing Management**: Create, view, update, delete listings; image upload and document upload with verification for listings.
- **Image Upload**: Sellers can upload custom images (JPG, PNG, WebP up to 5MB) for their listings via `/api/upload/image`. Images are stored in Supabase Storage and served via public URLs.
- **Transaction Management**: Secure purchase flow, status tracking (pending, escrowed, transfer_declared, receipt_confirmed, completed), document exchange, dispute resolution system.
- **Messaging**: Internal messaging between users with conversation tracking and unread counts. Dedicated Messagerie page (`/messagerie`) for centralized message management with search, conversation list, and real-time message threads.
- **User Dashboard**: Overview of user's listings, transactions, messages, and favorites.
- **Reviews**: Post-transaction rating system (1-5 stars) for buyers and sellers, with reply and reporting functionalities.
- **Notifications**: Real-time user notification system for various events (messages, document status, transactions, disputes, reviews). **Push Notifications** via Web Push API with service worker (`client/public/sw.js`) for real-time browser/mobile alerts.
- **Admin System**: Dispute management with detailed analytics, resolution workflows (refund processing), and audit logging. Document verification workflow. **Finance tab** for wallet management (view all wallets, approve/reject withdrawals, manual balance adjustments with full audit trail).
- **Advanced Search**: Filter listings by type (flight/hotel/activity), destination, price range (0-50000€), and travel dates.

### Mobile Optimization
- Responsive design with mobile-first approach
- Touch-friendly buttons with 44px minimum touch targets on mobile
- Mobile filter sheet for search page
- Optimized card layouts for small screens

## External Dependencies

### Third-Party Services
- **Stripe**: Payment gateway for buyer payments (`stripe-replit-sync`). Note: Stripe Connect is deprecated, replaced by internal wallet system.
- **Replit Auth**: OpenID Connect for user authentication (`openid-client`).
- **Supabase**: PostgreSQL database (eu-central-1) and Storage for file uploads.

### Key NPM Packages
- `drizzle-orm`, `drizzle-kit`: Database ORM and migrations.
- `@tanstack/react-query`: Server state management.
- `express`, `express-session`: Web server and session management.
- `passport`, `passport-local`: Authentication middleware.
- `zod`, `drizzle-zod`: Schema validation.
- `wouter`: Client-side routing.
- `shadcn/ui`: UI component library built on Radix UI.

### Environment Variables
- `DATABASE_URL`
- `SESSION_SECRET`
- `ISSUER_URL`
- `REPL_ID`
- Stripe credentials (managed via Replit connector system)
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`: For Web Push notifications (generate with `web-push generate-vapid-keys`)