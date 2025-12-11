// backend/src/services/escrow.service.ts
import { PrismaClient, TransactionStatus } from '@prisma/client';
import Stripe from 'stripe';
import { calculateFees } from '../utils/calculateFees';
import { sendEmail } from '../utils/email';

const prisma = new PrismaClient();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-11-20.acacia',
});

interface CreateEscrowTransactionParams {
  listingId: string;
  buyerId: string;
}

interface EscrowTransactionResult {
  transaction: any;
  clientSecret: string; // Pour Stripe Elements côté client
}

/**
 * 🔥 FONCTION CLÉ : Création d'une transaction en séquestre
 * 
 * Processus :
 * 1. Vérifier que l'annonce est disponible
 * 2. Calculer les frais (5% acheteur, 20% vendeur)
 * 3. Créer un Payment Intent Stripe avec destination du vendeur
 * 4. Créer l'enregistrement Transaction en BDD
 * 5. Bloquer l'annonce (status = PENDING_SALE)
 */
export async function createEscrowTransaction(
  params: CreateEscrowTransactionParams
): Promise<EscrowTransactionResult> {
  const { listingId, buyerId } = params;

  // 1. Récupérer l'annonce et vérifier disponibilité
  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    include: { seller: true },
  });

  if (!listing) {
    throw new Error('Annonce introuvable');
  }

  if (listing.status !== 'ACTIVE') {
    throw new Error('Annonce non disponible');
  }

  if (listing.sellerId === buyerId) {
    throw new Error('Vous ne pouvez pas acheter votre propre annonce');
  }

  // 2. Récupérer l'acheteur
  const buyer = await prisma.user.findUnique({
    where: { id: buyerId },
  });

  if (!buyer) {
    throw new Error('Acheteur introuvable');
  }

  // 3. Calculer les montants (en centimes)
  const resalePriceCents = Math.round(Number(listing.resalePrice) * 100);
  const fees = calculateFees(resalePriceCents);

  // 4. Vérifier que le vendeur a un compte Stripe Connect
  if (!listing.seller.stripeAccountId) {
    throw new Error(
      'Le vendeur doit configurer son compte Stripe Connect pour recevoir des paiements'
    );
  }

  // 5. Créer le Payment Intent Stripe avec destination
  // On utilise 'destination' pour envoyer les fonds au vendeur après release
  const paymentIntent = await stripe.paymentIntents.create({
    amount: fees.totalPaidByBuyer,
    currency: 'eur',
    customer: buyer.stripeCustomerId || undefined,
    metadata: {
      listingId,
      buyerId,
      sellerId: listing.sellerId,
      transactionType: 'escrow',
    },
    // Configuration pour séquestre avec Stripe Connect
    application_fee_amount: fees.buyerServiceFee + fees.sellerCommission,
    transfer_data: {
      destination: listing.seller.stripeAccountId,
    },
    // Les fonds restent bloqués jusqu'à capture manuelle
    capture_method: 'manual',
  });

  // 6. Créer la transaction en BDD
  const transaction = await prisma.transaction.create({
    data: {
      listingId,
      buyerId,
      sellerId: listing.sellerId,
      resalePrice: resalePriceCents,
      buyerServiceFee: fees.buyerServiceFee,
      sellerCommission: fees.sellerCommission,
      totalPaidByBuyer: fees.totalPaidByBuyer,
      netAmountToSeller: fees.netAmountToSeller,
      stripePaymentIntentId: paymentIntent.id,
      status: 'PAYMENT_PENDING',
    },
    include: {
      listing: true,
      buyer: true,
      seller: true,
    },
  });

  // 7. Bloquer l'annonce
  await prisma.listing.update({
    where: { id: listingId },
    data: { status: 'PENDING_SALE' },
  });

  // 8. Notifications
  await sendEmail({
    to: listing.seller.email,
    subject: 'Nouvelle demande d\'achat sur TROKANDA',
    template: 'seller-new-buyer',
    data: {
      sellerName: listing.seller.firstName,
      listingTitle: listing.title,
      buyerName: `${buyer.firstName} ${buyer.lastName}`,
      amount: (fees.netAmountToSeller / 100).toFixed(2),
    },
  });

  return {
    transaction,
    clientSecret: paymentIntent.client_secret!,
  };
}

/**
 * 🔥 Confirmation du paiement (appelé par webhook Stripe)
 */
export async function confirmPaymentReceived(
  paymentIntentId: string
): Promise<void> {
  const transaction = await prisma.transaction.findUnique({
    where: { stripePaymentIntentId: paymentIntentId },
    include: { buyer: true, seller: true, listing: true },
  });

  if (!transaction) {
    throw new Error('Transaction introuvable');
  }

  // Mettre à jour le statut : fonds maintenant en séquestre
  await prisma.transaction.update({
    where: { id: transaction.id },
    data: {
      status: 'FUNDS_IN_ESCROW',
      paidAt: new Date(),
    },
  });

  await prisma.listing.update({
    where: { id: transaction.listingId },
    data: { status: 'IN_TRANSFER' },
  });

  // Notifications
  await sendEmail({
    to: transaction.seller.email,
    subject: '💰 Paiement reçu - Action requise',
    template: 'seller-payment-received',
    data: {
      sellerName: transaction.seller.firstName,
      listingTitle: transaction.listing.title,
      amount: (transaction.netAmountToSeller / 100).toFixed(2),
      buyerEmail: transaction.buyer.email,
      transactionUrl: `${process.env.FRONTEND_URL}/transactions/${transaction.id}`,
    },
  });

  await sendEmail({
    to: transaction.buyer.email,
    subject: '✅ Paiement confirmé',
    template: 'buyer-payment-confirmed',
    data: {
      buyerName: transaction.buyer.firstName,
      listingTitle: transaction.listing.title,
    },
  });
}

/**
 * 🔥 Le vendeur soumet la preuve de transfert de nom
 */
export async function submitTransferProof(
  transactionId: string,
  sellerId: string,
  proofDocUrls: string[],
  notes?: string
): Promise<void> {
  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: { buyer: true, listing: true },
  });

  if (!transaction) {
    throw new Error('Transaction introuvable');
  }

  if (transaction.sellerId !== sellerId) {
    throw new Error('Non autorisé');
  }

  if (transaction.status !== 'FUNDS_IN_ESCROW') {
    throw new Error('Transaction dans un état invalide');
  }

  // Mettre à jour avec les preuves
  await prisma.transaction.update({
    where: { id: transactionId },
    data: {
      status: 'AWAITING_BUYER_CONFIRM',
      transferProofDocs: proofDocUrls,
      sellerNotes: notes,
      transferProofAt: new Date(),
    },
  });

  // Notification à l'acheteur
  await sendEmail({
    to: transaction.buyer.email,
    subject: '📄 Preuve de transfert reçue - Vérifiez les détails',
    template: 'buyer-transfer-proof-submitted',
    data: {
      buyerName: transaction.buyer.firstName,
      listingTitle: transaction.listing.title,
      transactionUrl: `${process.env.FRONTEND_URL}/transactions/${transaction.id}`,
    },
  });
}

/**
 * 🔥 L'acheteur confirme la réception/transfert
 */
export async function confirmTransferByBuyer(
  transactionId: string,
  buyerId: string
): Promise<void> {
  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: { seller: true, listing: true },
  });

  if (!transaction) {
    throw new Error('Transaction introuvable');
  }

  if (transaction.buyerId !== buyerId) {
    throw new Error('Non autorisé');
  }

  if (transaction.status !== 'AWAITING_BUYER_CONFIRM') {
    throw new Error('Transaction dans un état invalide');
  }

  // LIBÉRATION DES FONDS AU VENDEUR
  await releaseFundsToSeller(transaction);

  // Finaliser la transaction
  await prisma.transaction.update({
    where: { id: transactionId },
    data: {
      status: 'COMPLETED',
      completedAt: new Date(),
    },
  });

  await prisma.listing.update({
    where: { id: transaction.listingId },
    data: { status: 'SOLD' },
  });

  // Notifications de succès
  await sendEmail({
    to: transaction.seller.email,
    subject: '🎉 Transaction finalisée - Fonds libérés',
    template: 'seller-funds-released',
    data: {
      sellerName: transaction.seller.firstName,
      amount: (transaction.netAmountToSeller / 100).toFixed(2),
    },
  });
}

/**
 * 🔥 Libération effective des fonds vers le compte Stripe du vendeur
 */
async function releaseFundsToSeller(transaction: any): Promise<void> {
  if (!transaction.stripePaymentIntentId) {
    throw new Error('Pas de Payment Intent associé');
  }

  // Capturer le paiement (les fonds étaient en 'manual' capture)
  await stripe.paymentIntents.capture(transaction.stripePaymentIntentId);

  // Le transfert vers le vendeur se fait automatiquement via 'transfer_data'
  // Les frais sont déduits automatiquement (application_fee_amount)
}

/**
 * Ouvrir un litige (si l'acheteur conteste)
 */
export async function openDispute(
  transactionId: string,
  userId: string,
  reason: string
): Promise<void> {
  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
  });

  if (!transaction) {
    throw new Error('Transaction introuvable');
  }

  if (transaction.buyerId !== userId && transaction.sellerId !== userId) {
    throw new Error('Non autorisé');
  }

  await prisma.transaction.update({
    where: { id: transactionId },
    data: {
      status: 'DISPUTED',
      disputeReason: reason,
      disputeOpenedAt: new Date(),
    },
  });

  // Notification à l'équipe support
  await sendEmail({
    to: process.env.SUPPORT_EMAIL!,
    subject: '🚨 Nouveau litige ouvert',
    template: 'support-dispute-opened',
    data: {
      transactionId,
      reason,
    },
  });
}

export default {
  createEscrowTransaction,
  confirmPaymentReceived,
  submitTransferProof,
  confirmTransferByBuyer,
  openDispute,
};