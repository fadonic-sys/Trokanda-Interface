-- TROKANDA Database Schema for Supabase
-- Execute this in Supabase SQL Editor if you cannot use drizzle-kit push

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Sessions table (for express-session with connect-pg-simple)
CREATE TABLE IF NOT EXISTS sessions (
  sid VARCHAR PRIMARY KEY,
  sess JSONB NOT NULL,
  expire TIMESTAMP NOT NULL
);
CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON sessions (expire);

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT UNIQUE,
  name TEXT,
  avatar_url TEXT,
  phone TEXT,
  address TEXT,
  postal_code TEXT,
  city TEXT,
  country TEXT,
  is_admin BOOLEAN DEFAULT FALSE,
  role TEXT DEFAULT 'user',
  is_banned BOOLEAN DEFAULT FALSE,
  banned_at TIMESTAMP,
  ban_reason TEXT,
  banned_by VARCHAR,
  kyc_status TEXT DEFAULT 'not_started',
  kyc_submitted_at TIMESTAMP,
  kyc_verified_at TIMESTAMP,
  kyc_verified_by VARCHAR,
  kyc_rejection_reason TEXT,
  is_professional_seller BOOLEAN DEFAULT FALSE,
  tva_number TEXT,
  tva_country TEXT,
  tva_verified BOOLEAN DEFAULT FALSE,
  tva_verified_at TIMESTAMP,
  company_name TEXT,
  siret TEXT,
  legal_status TEXT,
  bank_details_encrypted TEXT,
  bank_account_holder TEXT,
  bank_country TEXT,
  bank_verified BOOLEAN DEFAULT FALSE,
  stripe_account_id TEXT,
  stripe_account_complete BOOLEAN DEFAULT FALSE,
  stripe_onboarding_started_at TIMESTAMP,
  stripe_onboarding_completed_at TIMESTAMP,
  average_rating DECIMAL(3, 2),
  review_count TEXT DEFAULT '0',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Listings table
CREATE TABLE IF NOT EXISTS listings (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  seller_id VARCHAR NOT NULL REFERENCES users(id),
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  destination TEXT NOT NULL,
  travel_date TEXT NOT NULL,
  original_price DECIMAL(10, 2) NOT NULL,
  selling_price DECIMAL(10, 2) NOT NULL,
  image_url TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  moderation_status TEXT DEFAULT 'pending_review',
  rejection_reason TEXT,
  moderated_by VARCHAR REFERENCES users(id),
  moderated_at TIMESTAMP,
  details TEXT,
  document_url TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  listing_id VARCHAR NOT NULL REFERENCES listings(id),
  buyer_id VARCHAR NOT NULL REFERENCES users(id),
  seller_id VARCHAR NOT NULL REFERENCES users(id),
  amount DECIMAL(10, 2) NOT NULL,
  buyer_fee DECIMAL(10, 2) NOT NULL,
  seller_fee DECIMAL(10, 2) NOT NULL,
  platform_fee DECIMAL(10, 2) NOT NULL,
  seller_amount DECIMAL(10, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  stripe_payment_intent_id TEXT,
  stripe_transfer_group TEXT,
  stripe_transfer_id TEXT,
  transfer_document_url TEXT,
  escrowed_at TIMESTAMP,
  validated_at TIMESTAMP,
  transfer_declared_at TIMESTAMP,
  transfer_notes TEXT,
  receipt_confirmed_at TIMESTAMP,
  buyer_rating TEXT,
  buyer_comment TEXT,
  release_error TEXT,
  release_attempted_at TIMESTAMP,
  funds_released_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMP
);

-- Disputes table
CREATE TABLE IF NOT EXISTS disputes (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  transaction_id VARCHAR NOT NULL REFERENCES transactions(id),
  initiator_id VARCHAR NOT NULL REFERENCES users(id),
  reason TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  resolution TEXT,
  resolved_by VARCHAR REFERENCES users(id),
  refund_type TEXT,
  refund_amount DECIMAL(10, 2),
  stripe_refund_id TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMP,
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Dispute Messages table
CREATE TABLE IF NOT EXISTS dispute_messages (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  dispute_id VARCHAR NOT NULL REFERENCES disputes(id),
  sender_id VARCHAR NOT NULL REFERENCES users(id),
  message TEXT NOT NULL,
  attachments JSONB,
  is_admin_message BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Messages table
CREATE TABLE IF NOT EXISTS messages (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  sender_id VARCHAR NOT NULL REFERENCES users(id),
  receiver_id VARCHAR NOT NULL REFERENCES users(id),
  listing_id VARCHAR REFERENCES listings(id),
  content TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Favorites table
CREATE TABLE IF NOT EXISTS favorites (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id VARCHAR NOT NULL REFERENCES users(id),
  listing_id VARCHAR NOT NULL REFERENCES listings(id),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Admin Audit Log table
CREATE TABLE IF NOT EXISTS admin_audit_log (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  admin_id VARCHAR NOT NULL REFERENCES users(id),
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id VARCHAR,
  details JSONB,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Listing Documents table
CREATE TABLE IF NOT EXISTS listing_documents (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  listing_id VARCHAR NOT NULL REFERENCES listings(id),
  document_type TEXT NOT NULL DEFAULT 'reservation_confirmation',
  filename TEXT NOT NULL,
  original_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size TEXT,
  mime_type TEXT,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'pending_verification',
  uploaded_by VARCHAR NOT NULL REFERENCES users(id),
  uploaded_at TIMESTAMP NOT NULL DEFAULT NOW(),
  verified_at TIMESTAMP,
  verified_by VARCHAR REFERENCES users(id),
  verification_notes TEXT
);

-- Reviews table
CREATE TABLE IF NOT EXISTS reviews (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  transaction_id VARCHAR NOT NULL REFERENCES transactions(id),
  reviewer_id VARCHAR NOT NULL REFERENCES users(id),
  reviewee_id VARCHAR NOT NULL REFERENCES users(id),
  rating TEXT NOT NULL,
  comment TEXT,
  reply TEXT,
  reply_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Review Reports table
CREATE TABLE IF NOT EXISTS review_reports (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  review_id VARCHAR NOT NULL REFERENCES reviews(id),
  reported_by VARCHAR NOT NULL REFERENCES users(id),
  reason TEXT NOT NULL,
  details TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id VARCHAR NOT NULL REFERENCES users(id),
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  action_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- User Activities table
CREATE TABLE IF NOT EXISTS user_activities (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id VARCHAR NOT NULL REFERENCES users(id),
  activity_type TEXT NOT NULL,
  listing_id VARCHAR REFERENCES listings(id),
  listing_type TEXT,
  destination TEXT,
  search_query TEXT,
  metadata JSONB,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- AI Recommendations table
CREATE TABLE IF NOT EXISTS ai_recommendations (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id VARCHAR NOT NULL REFERENCES users(id),
  listing_ids TEXT[] NOT NULL,
  reasoning TEXT,
  generated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMP NOT NULL
);

-- KYC Documents table
CREATE TABLE IF NOT EXISTS kyc_documents (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id VARCHAR NOT NULL REFERENCES users(id),
  document_type TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size TEXT,
  mime_type TEXT,
  uploaded_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Transaction Status History table
CREATE TABLE IF NOT EXISTS transaction_status_history (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  transaction_id VARCHAR NOT NULL REFERENCES transactions(id),
  from_status TEXT,
  to_status TEXT NOT NULL,
  changed_by VARCHAR REFERENCES users(id),
  notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_listings_seller ON listings(seller_id);
CREATE INDEX IF NOT EXISTS idx_listings_status ON listings(status);
CREATE INDEX IF NOT EXISTS idx_listings_type ON listings(type);
CREATE INDEX IF NOT EXISTS idx_listings_destination ON listings(destination);
CREATE INDEX IF NOT EXISTS idx_transactions_buyer ON transactions(buyer_id);
CREATE INDEX IF NOT EXISTS idx_transactions_seller ON transactions(seller_id);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_receiver ON messages(receiver_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewee ON reviews(reviewee_id);

-- Grant permissions (Supabase handles this automatically, but just in case)
-- GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres;
-- GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres;
