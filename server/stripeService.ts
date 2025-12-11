import { storage } from './storage';
import { getUncachableStripeClient } from './stripeClient';

// Commission structure for TROKANDA marketplace
// 20% platform fee + 5% seller fee + 5% buyer fee = 30% total
export const COMMISSION = {
  PLATFORM_FEE_PERCENT: 20,
  SELLER_FEE_PERCENT: 5,
  BUYER_FEE_PERCENT: 5,
};

export function calculateFees(sellingPrice: number) {
  const platformFee = (sellingPrice * COMMISSION.PLATFORM_FEE_PERCENT) / 100;
  const sellerFee = (sellingPrice * COMMISSION.SELLER_FEE_PERCENT) / 100;
  const buyerFee = (sellingPrice * COMMISSION.BUYER_FEE_PERCENT) / 100;
  
  // Total amount buyer pays = selling price + buyer fee
  const totalBuyerAmount = sellingPrice + buyerFee;
  
  // Amount seller receives = selling price - seller fee - platform fee
  const sellerReceives = sellingPrice - sellerFee - platformFee;
  
  return {
    sellingPrice,
    platformFee,
    sellerFee,
    buyerFee,
    totalBuyerAmount,
    sellerReceives,
  };
}

export class StripeService {
  // Create customer in Stripe
  async createCustomer(email: string, userId: string, name?: string) {
    const stripe = await getUncachableStripeClient();
    return await stripe.customers.create({
      email,
      name,
      metadata: { userId },
    });
  }

  // Get or create Stripe customer for a user
  async getOrCreateCustomer(userId: string) {
    const user = await storage.getUser(userId);
    if (!user) throw new Error('User not found');

    // Check if user already has a Stripe customer ID
    // For now, we'll create a new customer each time since we don't store it yet
    const stripe = await getUncachableStripeClient();
    
    // Search for existing customer by email
    const existingCustomers = await stripe.customers.list({
      email: user.email || undefined,
      limit: 1,
    });

    if (existingCustomers.data.length > 0) {
      return existingCustomers.data[0];
    }

    // Create new customer
    return await stripe.customers.create({
      email: user.email || undefined,
      name: user.name || undefined,
      metadata: { userId },
    });
  }

  // Create a payment intent for a listing purchase
  async createPaymentIntent(listingId: string, buyerId: string) {
    const stripe = await getUncachableStripeClient();
    
    const listing = await storage.getListing(listingId);
    if (!listing) throw new Error('Listing not found');
    if (listing.status !== 'active') throw new Error('Listing is not available');
    if (listing.sellerId === buyerId) throw new Error('Cannot purchase your own listing');

    const sellingPrice = parseFloat(listing.sellingPrice);
    const fees = calculateFees(sellingPrice);
    
    // Get or create customer
    const customer = await this.getOrCreateCustomer(buyerId);

    // Create payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(fees.totalBuyerAmount * 100), // Convert to cents
      currency: 'eur',
      customer: customer.id,
      metadata: {
        listingId,
        buyerId,
        sellerId: listing.sellerId,
        sellingPrice: sellingPrice.toString(),
        platformFee: fees.platformFee.toString(),
        sellerFee: fees.sellerFee.toString(),
        buyerFee: fees.buyerFee.toString(),
      },
      automatic_payment_methods: {
        enabled: true,
      },
    });

    return {
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      fees,
    };
  }

  // Confirm payment and create transaction
  async confirmPayment(paymentIntentId: string) {
    const stripe = await getUncachableStripeClient();
    
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    
    if (paymentIntent.status !== 'succeeded') {
      return { success: false, status: paymentIntent.status };
    }

    const { listingId, buyerId, sellerId, sellingPrice, platformFee, sellerFee, buyerFee } = paymentIntent.metadata;

    // Create transaction record
    const transaction = await storage.createTransaction({
      listingId,
      buyerId,
      sellerId,
      amount: sellingPrice,
      platformFee,
      sellerFee,
      buyerFee,
      stripePaymentIntentId: paymentIntentId,
    });

    // Update listing status to pending (awaiting confirmation)
    await storage.updateListingStatus(listingId, 'pending');

    return { success: true, transaction };
  }

  // Handle successful payment webhook
  async handlePaymentSucceeded(paymentIntent: any) {
    const { listingId, buyerId, sellerId, sellingPrice, platformFee, sellerFee, buyerFee } = paymentIntent.metadata;

    if (!listingId || !buyerId || !sellerId) {
      console.log('Payment intent missing marketplace metadata, skipping');
      return;
    }

    // Check if transaction already exists
    const existingTransactions = await storage.getTransactionsByListing(listingId);
    const existing = existingTransactions.find(t => t.stripePaymentIntentId === paymentIntent.id);
    
    if (existing) {
      console.log('Transaction already exists for payment intent:', paymentIntent.id);
      return;
    }

    // Create transaction record
    const transaction = await storage.createTransaction({
      listingId,
      buyerId,
      sellerId,
      amount: sellingPrice,
      platformFee,
      sellerFee,
      buyerFee,
      stripePaymentIntentId: paymentIntent.id,
    });

    // Update listing status to pending
    await storage.updateListingStatus(listingId, 'pending');

    console.log('Created transaction:', transaction.id);
    return transaction;
  }
}

export const stripeService = new StripeService();
