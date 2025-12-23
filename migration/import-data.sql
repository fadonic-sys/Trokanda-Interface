-- TROKANDA Data Migration to Supabase
-- Generated: 2025-12-23
-- Run this in Supabase SQL Editor

-- =============================================
-- 1. USERS (11 records)
-- =============================================
INSERT INTO users (id, email, name, avatar_url, phone, country, created_at, updated_at, stripe_account_id, stripe_account_complete, stripe_onboarding_started_at, stripe_onboarding_completed_at, is_admin, average_rating, review_count, address, postal_code, city, is_professional_seller, tva_number, tva_country, tva_verified, tva_verified_at, company_name, siret, legal_status, bank_details_encrypted, bank_account_holder, bank_country, bank_verified, role, is_banned, banned_at, ban_reason, banned_by, kyc_status, kyc_submitted_at, kyc_verified_at, kyc_verified_by, kyc_rejection_reason) VALUES
('DJPpvU', 'DJPpvU@example.com', 'John Doe', NULL, NULL, NULL, '2025-12-11 06:11:00.917895', '2025-12-11 06:11:00.917895', NULL, false, NULL, NULL, false, NULL, 0, NULL, NULL, NULL, false, NULL, NULL, false, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, 'user', false, NULL, NULL, NULL, 'not_started', NULL, NULL, NULL, NULL),
('test-checkout-user-001', 'checkout-test@example.com', 'Test Buyer', NULL, NULL, NULL, '2025-12-12 13:44:12.643031', '2025-12-12 13:44:12.643031', NULL, false, NULL, NULL, false, NULL, 0, NULL, NULL, NULL, false, NULL, NULL, false, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, 'user', false, NULL, NULL, NULL, 'not_started', NULL, NULL, NULL, NULL),
('test-purchase-flow-002', 'purchase-test@example.com', 'Buyer Test', NULL, NULL, NULL, '2025-12-12 14:01:10.557257', '2025-12-12 14:01:10.557257', NULL, false, NULL, NULL, false, NULL, 0, NULL, NULL, NULL, false, NULL, NULL, false, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, 'user', false, NULL, NULL, NULL, 'not_started', NULL, NULL, NULL, NULL),
('test-purchase-flow-003', 'purchase-test3@example.com', 'Buyer Test', NULL, NULL, NULL, '2025-12-12 14:03:34.687339', '2025-12-12 14:03:34.687339', NULL, false, NULL, NULL, false, NULL, 0, NULL, NULL, NULL, false, NULL, NULL, false, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, 'user', false, NULL, NULL, NULL, 'not_started', NULL, NULL, NULL, NULL),
('admin-test-yFxoIV', 'admin-test-cNYjJ-@example.com', 'Admin User', NULL, NULL, NULL, '2025-12-12 16:00:16.290558', '2025-12-12 16:01:12.446', NULL, false, NULL, NULL, true, NULL, 0, NULL, NULL, NULL, false, NULL, NULL, false, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, 'user', false, NULL, NULL, NULL, 'not_started', NULL, NULL, NULL, NULL),
('admin-finance-test-slCjWG', 'admin-finance-T_GgqC@example.com', 'Finance Admin', NULL, NULL, NULL, '2025-12-13 09:54:14.26', '2025-12-13 09:54:55.754', NULL, false, NULL, NULL, true, NULL, 0, NULL, NULL, NULL, false, NULL, NULL, false, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, 'user', false, NULL, NULL, NULL, 'not_started', NULL, NULL, NULL, NULL),
('48455247', 'fadonic@gmail.com', 'fadonic', NULL, NULL, NULL, '2025-12-13 13:27:34.060151', '2025-12-13 13:27:34.060151', NULL, false, NULL, NULL, false, NULL, 0, NULL, NULL, NULL, false, NULL, NULL, false, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, 'user', false, NULL, NULL, NULL, 'not_started', NULL, NULL, NULL, NULL),
('B362ZZ', 'B362ZZ@example.com', 'John Doe', NULL, NULL, NULL, '2025-12-13 14:28:06.80271', '2025-12-13 14:28:06.80271', NULL, false, NULL, NULL, false, NULL, 0, NULL, NULL, NULL, false, NULL, NULL, false, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, 'user', false, NULL, NULL, NULL, 'not_started', NULL, NULL, NULL, NULL),
('51324346', 'donagis2023@gmail.com', 'donagis2023', NULL, NULL, NULL, '2025-12-13 22:11:27.188077', '2025-12-13 22:11:27.188077', NULL, false, NULL, NULL, false, NULL, 0, NULL, NULL, NULL, false, NULL, NULL, false, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, 'user', false, NULL, NULL, NULL, 'not_started', NULL, NULL, NULL, NULL),
('51637554', 'atoroyoussouf931@gmail.com', 'Youssouf', NULL, '0605848242', 'FR', '2025-12-20 16:49:20.298841', '2025-12-20 18:02:42.591', NULL, false, NULL, NULL, false, NULL, 0, '1, Rue Roche d''Argent', '86022', 'Poitiers', false, NULL, NULL, false, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, 'user', false, NULL, NULL, NULL, 'not_started', NULL, NULL, NULL, NULL),
('40990239', 'adonice.fagbohoun@gmail.com', 'Adonice Audiace freddy FAGBOHOUN', NULL, '0668455396', 'FR', '2025-12-11 06:44:22.845981', '2025-12-22 11:35:42.223', NULL, false, NULL, NULL, true, NULL, 0, '60 Boulevard de Bezons', '78500', 'Sartrouville', false, NULL, NULL, false, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, 'user', false, NULL, NULL, NULL, 'not_started', NULL, NULL, NULL, NULL)
ON CONFLICT (id) DO NOTHING;

-- =============================================
-- 2. LISTINGS (7 records)
-- =============================================
INSERT INTO listings (id, seller_id, type, title, description, destination, travel_date, original_price, selling_price, image_url, status, details, document_url, created_at, moderation_status, rejection_reason, moderated_by, moderated_at) VALUES
('9462c8fd-b877-423e-8e36-c7ee0fb37d88', '40990239', 'hotel', 'Séjour de 2 nuitées Hotel 4* Paris ', NULL, 'Paris Gare de l''Est ', '15 au 19/12', 650.00, 600.00, NULL, 'active', NULL, NULL, '2025-12-11 06:47:13.570163', 'approved', NULL, '40990239', '2025-12-13 13:32:53.805'),
('74dc12cf-c919-492a-b0cf-7c3eb1a5bc27', '51324346', 'hotel', 'Hotel merken  - Paris', NULL, 'Paris', '14 déc. - 30 déc. 2025', 1000.00, 650.00, NULL, 'active', NULL, NULL, '2025-12-13 22:18:12.373383', 'approved', NULL, '40990239', '2025-12-13 22:20:33.454'),
('8fdba4cc-26d5-4077-b89e-09db463e6ebf', '48455247', 'activity', 'Musée de L''ILLUSION ', 'Bonjour, 
Suit  à un empechement, je ne pourrai plus me rendre pouyr ma visite au Musée de l''illusion alors que je voulais vraiement y aller. ', 'Paris ', '28/12/25', 85.00, 53.00, '/objects/uploads/b4218ec0-79a5-42fb-a56a-07035f9bed90', 'active', NULL, NULL, '2025-12-13 13:31:39.920706', 'approved', NULL, '40990239', '2025-12-13 13:32:51.669'),
('7767ec73-4d04-4d50-8a7b-a3600f958a44', '40990239', 'hotel', 'La villa Sorel - Boulogne Billancourt', NULL, 'Boulogne Billancourt', '20 janv. - 31 janv. 2026', 560.00, 345.00, '/objects/uploads/63bc940d-8026-47d6-adf8-997910e421f6', 'active', NULL, NULL, '2025-12-20 16:58:30.318734', 'approved', NULL, '40990239', '2025-12-20 17:18:25.216'),
('99fa81e2-72ee-4e2b-993f-7dee644c34d4', '40990239', 'activity', 'Sky Alpes Côtes d''Azure - Auvergne-Rhône-Alpes, France métropolitaine', NULL, 'Auvergne-Rhône-Alpes, France métropolitaine', '29 déc. 2025 à 10:30', 360.00, 234.00, '/objects/uploads/a5492c75-6a0e-42fa-b5e4-b81c18be8937', 'active', NULL, NULL, '2025-12-21 14:27:22.619833', 'approved', NULL, '40990239', '2025-12-21 14:28:48.251'),
('73f32a72-59ff-4b4a-8198-79b7b7ad37ac', '51637554', 'activity', 'Musée d''Orsay - Paris, France', NULL, 'Paris, France', '24 déc. 2025 à 17:50', 25.00, 17.00, '/objects/uploads/7f71086b-eea5-48c0-b069-31f7982abf2e', 'pending', NULL, NULL, '2025-12-20 16:58:34.928773', 'approved', NULL, '40990239', '2025-12-20 18:00:52.861'),
('439884bf-a4d3-4edc-8faf-17fa74c26acc', '48455247', 'flight', 'Air France - Paris CDG → Bénin', 'Je vends mon billet parce que pour des raisons professionnelles je ne pourrais plus rentrer donc je revends pour des personnes intéressé, ', 'Bénin', '24 déc. 2025 - 24 janv. 2026', 1400.00, 1090.00, '/objects/uploads/9bf140ea-f793-4a43-9364-013702008d36', 'pending', NULL, NULL, '2025-12-13 14:00:43.168205', 'approved', NULL, '40990239', '2025-12-13 14:02:22.518')
ON CONFLICT (id) DO NOTHING;

-- =============================================
-- 3. TRANSACTIONS (2 records)
-- =============================================
INSERT INTO transactions (id, listing_id, buyer_id, seller_id, amount, buyer_fee, seller_fee, platform_fee, status, stripe_payment_intent_id, created_at, completed_at, transfer_document_url, validated_at, funds_released_at, seller_amount, stripe_transfer_group, stripe_transfer_id, escrowed_at, transfer_declared_at, transfer_notes, receipt_confirmed_at, buyer_rating, buyer_comment, release_error, release_attempted_at) VALUES
('30c9c126-dd7c-48b0-93dc-39ef220046fb', '73f32a72-59ff-4b4a-8198-79b7b7ad37ac', '40990239', '51637554', 17.00, 0.85, 0.00, 3.40, 'pending', 'pi_3Sh7ldL7YLdw07JJ1f9VComv', '2025-12-22 12:05:07.280836', NULL, NULL, NULL, NULL, 13.60, 'TROKANDA_73f32a72-59ff-4b4a-8198-79b7b7ad37ac_1766404753107', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
('d83d97ca-2592-4cfe-900d-cf9f78c1fd50', '439884bf-a4d3-4edc-8faf-17fa74c26acc', '40990239', '48455247', 1090.00, 54.50, 54.50, 218.00, 'pending', 'pi_3Sh8ELL7YLdw07JJ111w9YAE', '2025-12-22 12:29:32.381127', NULL, NULL, NULL, NULL, 817.50, 'TROKANDA_439884bf-a4d3-4edc-8faf-17fa74c26acc_1766406533113', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL)
ON CONFLICT (id) DO NOTHING;

-- =============================================
-- 4. MESSAGES (7 records)
-- =============================================
INSERT INTO messages (id, sender_id, receiver_id, listing_id, content, is_read, created_at) VALUES
('e62ff761-3993-46c3-b83b-fd8e37f01ae6', '40990239', '51637554', '7767ec73-4d04-4d50-8a7b-a3600f958a44', 'Hello comment vas-tu ', true, '2025-12-20 19:05:22.220913'),
('cbf587bc-eb9a-40b0-b899-a612ffea58e6', '40990239', '51637554', '7767ec73-4d04-4d50-8a7b-a3600f958a44', 'Je suis très occupé là ', true, '2025-12-20 19:05:29.527084'),
('87e289b8-63f2-4b17-bcaf-9a5f55e42f7b', '40990239', '48455247', '439884bf-a4d3-4edc-8faf-17fa74c26acc', 'Bonjour je suis intéressé par votre annonce ', true, '2025-12-13 14:44:27.068931'),
('721240ca-c91f-4d32-9f3b-ba85270c3bb8', '40990239', '51637554', '7767ec73-4d04-4d50-8a7b-a3600f958a44', 'Tu veux quoi ', true, '2025-12-20 19:05:37.663091'),
('9bc03818-16a5-4cc4-80a9-1046ef09e4ae', '40990239', '51637554', '73f32a72-59ff-4b4a-8198-79b7b7ad37ac', 'Hello', false, '2025-12-22 12:56:12.349291'),
('f7859ed1-ef9d-4390-84d5-7f1bb2fcbe00', '51637554', '40990239', '7767ec73-4d04-4d50-8a7b-a3600f958a44', 'Hello', true, '2025-12-20 19:03:31.477997'),
('a33f69c0-3173-4162-a94d-131275033539', '48455247', '40990239', '439884bf-a4d3-4edc-8faf-17fa74c26acc', 'Oui c''est disponible merci', true, '2025-12-13 14:45:11.7192')
ON CONFLICT (id) DO NOTHING;

-- =============================================
-- 5. FAVORITES (1 record)
-- =============================================
INSERT INTO favorites (id, user_id, listing_id, created_at) VALUES
('1e1fc12f-7e8e-4037-9ac9-ba4e3fa99a8a', '40990239', '99fa81e2-72ee-4e2b-993f-7dee644c34d4', '2025-12-21 15:52:40.726772')
ON CONFLICT (id) DO NOTHING;

-- =============================================
-- 6. NOTIFICATIONS (13 records)
-- =============================================
INSERT INTO notifications (id, user_id, type, title, message, action_url, is_read, created_at) VALUES
('8e7c4414-081f-49dd-ab64-bd6b7e9a33c9', '40990239', 'transaction_update', 'Annonce approuvée', 'Votre annonce "Séjour de 2 nuitées Hotel 4* Paris " a été approuvée et est maintenant visible.', '/listings/9462c8fd-b877-423e-8e36-c7ee0fb37d88', true, '2025-12-13 13:32:53.891773'),
('664a5452-1fc8-4c30-a68c-c016a787a5bf', '48455247', 'transaction_update', 'Annonce approuvée', 'Votre annonce "Musée de L''ILLUSION " a été approuvée et est maintenant visible.', '/listings/8fdba4cc-26d5-4077-b89e-09db463e6ebf', true, '2025-12-13 13:32:51.675981'),
('e8dbcf01-5453-47c5-bfe3-2d41de773caf', '48455247', 'transaction_update', 'Annonce approuvée', 'Votre annonce "Air France - Paris CDG → Bénin" a été approuvée et est maintenant visible.', '/listing/439884bf-a4d3-4edc-8faf-17fa74c26acc', true, '2025-12-13 14:02:22.525689'),
('049dfd71-a223-474f-8671-d91aa0c0e69e', '51324346', 'transaction_update', 'Annonce approuvée', 'Votre annonce "Hotel merken  - Paris" a été approuvée et est maintenant visible.', '/listing/74dc12cf-c919-492a-b0cf-7c3eb1a5bc27', true, '2025-12-13 22:20:33.460997'),
('2ab26325-7f86-4724-9898-dfcffa079433', '40990239', 'transaction_update', 'Annonce approuvée', 'Votre annonce "La villa Sorel - Boulogne Billancourt" a été approuvée et est maintenant visible.', '/listing/7767ec73-4d04-4d50-8a7b-a3600f958a44', true, '2025-12-20 17:18:25.22076'),
('0f67e389-7773-41fd-a4a6-b848919e4d8a', '51637554', 'transaction_update', 'Annonce rejetée', 'Votre annonce "Musée d''Orsay - Paris, France" a été rejetée. Raison: Document non conforme', '/listing/73f32a72-59ff-4b4a-8198-79b7b7ad37ac', true, '2025-12-20 17:18:22.315187'),
('097f5906-4568-401b-95f1-86a66112fd49', '51637554', 'transaction_update', 'Annonce approuvée', 'Votre annonce "Musée d''Orsay - Paris, France" a été approuvée et est maintenant visible.', '/listing/73f32a72-59ff-4b4a-8198-79b7b7ad37ac', true, '2025-12-20 18:00:52.866796'),
('dc72e59a-facb-4a31-b5f8-1a1d11ea1bdc', '40990239', 'new_message', 'Nouveau message', 'Youssouf vous a envoyé un message', '/messagerie?userId=51637554&listingId=7767ec73-4d04-4d50-8a7b-a3600f958a44', true, '2025-12-20 19:03:31.488295'),
('4c042726-b8b8-41d6-ba53-9add54026c2e', '51637554', 'new_message', 'Nouveau message', 'Adonice Audiace freddy FAGBOHOUN vous a envoyé un message', '/messagerie?userId=40990239&listingId=7767ec73-4d04-4d50-8a7b-a3600f958a44', false, '2025-12-20 19:05:22.226405'),
('eb978d2e-fd7a-4be7-9c4d-ee53c51cf394', '51637554', 'new_message', 'Nouveau message', 'Adonice Audiace freddy FAGBOHOUN vous a envoyé un message', '/messagerie?userId=40990239&listingId=7767ec73-4d04-4d50-8a7b-a3600f958a44', true, '2025-12-20 19:05:29.531175'),
('da7a1866-446e-4233-a7db-1ce808b4c151', '51637554', 'new_message', 'Nouveau message', 'Adonice Audiace freddy FAGBOHOUN vous a envoyé un message', '/messagerie?userId=40990239&listingId=7767ec73-4d04-4d50-8a7b-a3600f958a44', true, '2025-12-20 19:05:37.666884'),
('560875e0-6396-4409-a61e-601764607902', '40990239', 'transaction_update', 'Annonce approuvée', 'Votre annonce "Sky Alpes Côtes d''Azure - Auvergne-Rhône-Alpes, France métropolitaine" a été approuvée et est maintenant visible.', '/listing/99fa81e2-72ee-4e2b-993f-7dee644c34d4', true, '2025-12-21 14:28:48.256885'),
('7703dcc5-bba9-4c8b-8002-3420eb75421b', '51637554', 'new_message', 'Nouveau message', 'Adonice Audiace freddy FAGBOHOUN vous a envoyé un message', '/messagerie?userId=40990239&listingId=73f32a72-59ff-4b4a-8198-79b7b7ad37ac', false, '2025-12-22 12:56:12.355931')
ON CONFLICT (id) DO NOTHING;

-- =============================================
-- MIGRATION COMPLETE
-- =============================================
-- Total records migrated:
-- - Users: 11
-- - Listings: 7
-- - Transactions: 2
-- - Messages: 7
-- - Favorites: 1
-- - Notifications: 13
-- =============================================
