import { storage } from './storage';
import { getUncachableStripeClient } from './stripeClient';

// Commission structure for TROKANDA marketplace
// Buyer pays: listing price + 5%
// Seller pays: 20% platform commission + 5% seller fee = 25% total
// Seller receives: listing price - 25% = 75%
// Platform keeps: 30% total (20% + 5% from seller + 5% from buyer)
export const COMMISSION = {
  PLATFORM_FEE_PERCENT: 20,  // Platform takes 20% from seller
  SELLER_FEE_PERCENT: 5,     // Additional 5% seller fee
  BUYER_FEE_PERCENT: 5,      // Buyer pays extra 5%
};

export function calculateFees(sellingPrice: number) {
  // Platform takes 20% from seller
  const platformFee = (sellingPrice * COMMISSION.PLATFORM_FEE_PERCENT) / 100;
  // Seller pays additional 5%
  const sellerFee = (sellingPrice * COMMISSION.SELLER_FEE_PERCENT) / 100;
  // Buyer pays an additional 5%
  const buyerFee = (sellingPrice * COMMISSION.BUYER_FEE_PERCENT) / 100;
  
  // Total amount buyer pays = selling price + buyer fee (5%)
  const totalBuyerAmount = sellingPrice + buyerFee;
  
  // Amount seller receives = selling price - 20% platform - 5% seller fee = 75%
  const sellerReceives = sellingPrice - platformFee - sellerFee;
  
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

  // Create a payment intent for a listing purchase (non-Connect version)
  // Note: For marketplace, use createConnectPaymentIntent instead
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
    
    // Generate unique transfer group for tracking
    const transferGroup = `TROKANDA_${listingId}_${Date.now()}`;

    // Create payment intent with MANUAL CAPTURE for escrow
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(fees.totalBuyerAmount * 100), // Convert to cents
      currency: 'eur',
      customer: customer.id,
      capture_method: 'manual', // ESCROW: Authorize but don't capture immediately
      metadata: {
        listingId,
        buyerId,
        sellerId: listing.sellerId,
        sellingPrice: sellingPrice.toString(),
        platformFee: fees.platformFee.toString(),
        sellerFee: fees.sellerFee.toString(),
        buyerFee: fees.buyerFee.toString(),
        sellerAmount: fees.sellerReceives.toFixed(2),
        transferGroup,
      },
      automatic_payment_methods: {
        enabled: true,
      },
    });

    return {
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      fees,
      transferGroup,
    };
  }

  // Confirm payment and create transaction
  async confirmPayment(paymentIntentId: string) {
    const stripe = await getUncachableStripeClient();
    
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    
    // For manual capture (escrow), valid statuses are 'requires_capture' or 'succeeded'
    if (paymentIntent.status !== 'succeeded' && paymentIntent.status !== 'requires_capture') {
      return { success: false, status: paymentIntent.status };
    }

    const { listingId, buyerId, sellerId, sellingPrice, platformFee, sellerFee, buyerFee, sellerAmount, transferGroup } = paymentIntent.metadata;

    // Calculate seller amount if not in metadata (for backward compatibility)
    const price = parseFloat(sellingPrice || '0');
    const platFee = parseFloat(platformFee || '0');
    const sellFee = parseFloat(sellerFee || '0');
    const calculatedSellerAmount = sellerAmount || (price - platFee - sellFee).toFixed(2);

    // Create transaction record
    const transaction = await storage.createTransaction({
      listingId,
      buyerId,
      sellerId,
      amount: sellingPrice,
      platformFee,
      sellerFee,
      buyerFee,
      sellerAmount: calculatedSellerAmount,
      stripePaymentIntentId: paymentIntentId,
      stripeTransferGroup: transferGroup || null,
    });

    // Update listing status to pending (awaiting confirmation)
    await storage.updateListingStatus(listingId, 'pending');

    return { success: true, transaction };
  }

  // Handle successful payment webhook (works for both captured and requires_capture status)
  async handlePaymentSucceeded(paymentIntent: any) {
    const { listingId, buyerId, sellerId, sellingPrice, platformFee, sellerFee, buyerFee, sellerAmount, transferGroup } = paymentIntent.metadata;

    if (!listingId || !buyerId || !sellerId) {
      console.log('Payment intent missing marketplace metadata, skipping');
      return;
    }
    
    // For manual capture mode, the webhook fires when payment is authorized (requires_capture)
    // We create the transaction at this point, actual capture happens when buyer confirms receipt
    console.log(`[webhook] Processing payment intent ${paymentIntent.id}, status: ${paymentIntent.status}`);

    // Check if transaction already exists
    const existingTransactions = await storage.getTransactionsByListing(listingId);
    const existing = existingTransactions.find(t => t.stripePaymentIntentId === paymentIntent.id);
    
    if (existing) {
      console.log('Transaction already exists for payment intent:', paymentIntent.id);
      return;
    }

    // Calculate seller amount if not in metadata (for backward compatibility)
    const price = parseFloat(sellingPrice || '0');
    const platFee = parseFloat(platformFee || '0');
    const sellFee = parseFloat(sellerFee || '0');
    const calculatedSellerAmount = sellerAmount || (price - platFee - sellFee).toFixed(2);

    // Create transaction record
    const transaction = await storage.createTransaction({
      listingId,
      buyerId,
      sellerId,
      amount: sellingPrice,
      platformFee,
      sellerFee,
      buyerFee,
      sellerAmount: calculatedSellerAmount,
      stripePaymentIntentId: paymentIntent.id,
      stripeTransferGroup: transferGroup || null,
    });

    // Update listing status to pending
    await storage.updateListingStatus(listingId, 'pending');

    console.log('Created transaction:', transaction.id);
    return transaction;
  }

  // Create a Stripe Connect Express account for a seller
  async createConnectAccount(userId: string, email: string) {
    const stripe = await getUncachableStripeClient();
    
    // Check if user already has a Stripe account
    const user = await storage.getUser(userId);
    if (!user) throw new Error('User not found');
    
    if (user.stripeAccountId) {
      // Return existing account
      const account = await stripe.accounts.retrieve(user.stripeAccountId);
      return { accountId: user.stripeAccountId, account };
    }

    // Create new Express account
    const account = await stripe.accounts.create({
      type: 'express',
      country: 'FR',
      email: email,
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true },
      },
      metadata: {
        userId,
        platform: 'trokanda',
      },
    });

    // Update user with Stripe account ID
    await storage.updateUserStripeAccount(userId, account.id);

    return { accountId: account.id, account };
  }

  // Generate Stripe Connect onboarding link
  async createAccountLink(accountId: string, refreshUrl: string, returnUrl: string) {
    const stripe = await getUncachableStripeClient();

    const accountLink = await stripe.accountLinks.create({
      account: accountId,
      refresh_url: refreshUrl,
      return_url: returnUrl,
      type: 'account_onboarding',
    });

    return { url: accountLink.url };
  }

  // Check if a seller's Stripe account is complete
  async checkAccountStatus(accountId: string) {
    const stripe = await getUncachableStripeClient();
    
    const account = await stripe.accounts.retrieve(accountId);
    
    return {
      accountId: account.id,
      chargesEnabled: account.charges_enabled,
      detailsSubmitted: account.details_submitted,
      payoutsEnabled: account.payouts_enabled,
      isComplete: account.charges_enabled && account.details_submitted,
    };
  }

  // Handle account.updated webhook
  async handleAccountUpdated(account: any) {
    // Find user by Stripe account ID and update status
    const isComplete = account.charges_enabled && account.details_submitted;
    await storage.updateStripeAccountStatus(account.id, isComplete);
    
    console.log(`Stripe account ${account.id} updated - complete: ${isComplete}`);
    return { accountId: account.id, isComplete };
  }

  // Handle transfer.created webhook - update transaction with transfer details
  async handleTransferCreated(transfer: any) {
    // Find transaction by transfer group
    const transferGroup = transfer.transfer_group;
    if (!transferGroup) {
      console.log('[webhook] Transfer has no transfer_group, skipping');
      return;
    }

    // Extract listing ID from transfer group (format: TROKANDA_listingId_timestamp)
    const parts = transferGroup.split('_');
    if (parts.length < 2 || parts[0] !== 'TROKANDA') {
      console.log('[webhook] Transfer group format not recognized:', transferGroup);
      return;
    }

    const listingId = parts[1];
    const transactionList = await storage.getTransactionsByListing(listingId);
    
    // Find transaction that matches this transfer group
    for (const transaction of transactionList) {
      if (transaction.stripeTransferGroup === transferGroup) {
        await storage.updateTransaction(transaction.id, {
          stripeTransferId: transfer.id,
          sellerAmount: (transfer.amount / 100).toString(),
          fundsReleasedAt: new Date(),
        });
        console.log(`[webhook] Updated transaction ${transaction.id} with transfer ${transfer.id}`);
        return;
      }
    }

    console.log('[webhook] No matching transaction found for transfer group:', transferGroup);
  }

  // Handle transfer.reversed webhook - mark funds as reversed
  async handleTransferReversed(transfer: any) {
    const transferGroup = transfer.transfer_group;
    if (!transferGroup) {
      console.log('[webhook] Reversed transfer has no transfer_group, skipping');
      return;
    }

    const parts = transferGroup.split('_');
    if (parts.length < 2 || parts[0] !== 'TROKANDA') {
      console.log('[webhook] Transfer group format not recognized:', transferGroup);
      return;
    }

    const listingId = parts[1];
    const transactionList = await storage.getTransactionsByListing(listingId);
    
    for (const transaction of transactionList) {
      if (transaction.stripeTransferId === transfer.id) {
        // Clear transfer details and seller amount to indicate reversal
        await storage.clearTransferDetails(transaction.id);
        
        // Update transaction status to indicate issue
        await storage.updateTransactionStatus(transaction.id, "disputed");
        
        console.log(`[webhook] Transfer ${transfer.id} reversed for transaction ${transaction.id}`);
        return;
      }
    }

    console.log('[webhook] No matching transaction found for reversed transfer:', transfer.id);
  }

  // Release escrowed funds to seller after buyer confirms
  async releaseEscrowFunds(transactionId: string) {
    const stripe = await getUncachableStripeClient();
    
    const transaction = await storage.getTransaction(transactionId);
    if (!transaction) throw new Error('Transaction not found');
    if (!transaction.stripePaymentIntentId) throw new Error('No payment intent for this transaction');
    
    // Get seller's Stripe account
    const seller = await storage.getUser(transaction.sellerId);
    if (!seller?.stripeAccountId) {
      throw new Error('Seller does not have a Stripe account configured');
    }

    // Retrieve payment intent to get the charge
    const paymentIntent = await stripe.paymentIntents.retrieve(transaction.stripePaymentIntentId);
    
    // For destination charges, the transfer happens automatically
    // We just need to track it and update our records
    // The transfer is already made to the connected account when using destination charges
    
    // If there's a transfer group, we can track the transfer
    if (paymentIntent.transfer_group) {
      // List transfers in this group
      const transfers = await stripe.transfers.list({
        transfer_group: paymentIntent.transfer_group,
        limit: 1,
      });

      if (transfers.data.length > 0) {
        const transfer = transfers.data[0];
        console.log(`Found transfer ${transfer.id} for amount ${transfer.amount} cents`);
        
        // Update transaction with transfer details
        await storage.updateTransaction(transactionId, {
          stripeTransferId: transfer.id,
          fundsReleasedAt: new Date(),
        });
      }
    }

    return { 
      success: true,
      message: 'Funds released to seller',
      paymentIntentId: transaction.stripePaymentIntentId,
    };
  }

  // Create payment intent with Stripe Connect (destination charge)
  async createConnectPaymentIntent(listingId: string, buyerId: string) {
    const stripe = await getUncachableStripeClient();
    
    const listing = await storage.getListing(listingId);
    if (!listing) throw new Error('Listing not found');
    if (listing.status !== 'active') throw new Error('Listing is not available');
    if (listing.sellerId === buyerId) throw new Error('Cannot purchase your own listing');

    // Get seller's Stripe account
    const seller = await storage.getUser(listing.sellerId);
    if (!seller?.stripeAccountId) {
      throw new Error('Le vendeur doit compléter son onboarding Stripe avant de pouvoir vendre');
    }

    // Check if seller account is complete
    const accountStatus = await this.checkAccountStatus(seller.stripeAccountId);
    if (!accountStatus.isComplete) {
      throw new Error('Le compte Stripe du vendeur n\'est pas encore vérifié');
    }

    const sellingPrice = parseFloat(listing.sellingPrice);
    const fees = calculateFees(sellingPrice);
    
    // Get or create customer
    const customer = await this.getOrCreateCustomer(buyerId);

    // Generate unique transfer group for escrow tracking
    const transferGroup = `TROKANDA_${listingId}_${Date.now()}`;

    // Application fee = platform commission (20%) + buyer fee (5%)
    const applicationFeeAmount = Math.round((fees.platformFee + fees.buyerFee) * 100);

    // Create payment intent with destination charge and MANUAL CAPTURE for escrow
    // This authorizes the payment but doesn't capture until we call capturePaymentIntent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(fees.totalBuyerAmount * 100), // Convert to cents
      currency: 'eur',
      customer: customer.id,
      capture_method: 'manual', // ESCROW: Authorize but don't capture immediately
      application_fee_amount: applicationFeeAmount,
      transfer_data: {
        destination: seller.stripeAccountId,
      },
      transfer_group: transferGroup,
      metadata: {
        listingId,
        buyerId,
        sellerId: listing.sellerId,
        sellingPrice: sellingPrice.toString(),
        platformFee: fees.platformFee.toString(),
        sellerFee: fees.sellerFee.toString(),
        buyerFee: fees.buyerFee.toString(),
        sellerAmount: fees.sellerReceives.toString(),
        transferGroup,
      },
      automatic_payment_methods: {
        enabled: true,
      },
    });

    return {
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      fees,
      transferGroup,
    };
  }

  // Capture an authorized payment intent (for escrow release)
  // Called when buyer confirms receipt of the reservation
  async capturePaymentIntent(paymentIntentId: string) {
    const stripe = await getUncachableStripeClient();
    
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    
    if (paymentIntent.status !== 'requires_capture') {
      throw new Error(`Cannot capture payment: status is ${paymentIntent.status}, expected requires_capture`);
    }
    
    // Capture the full amount
    const capturedIntent = await stripe.paymentIntents.capture(paymentIntentId);
    
    console.log(`[Stripe] Captured payment ${paymentIntentId}, status: ${capturedIntent.status}`);
    
    return {
      success: true,
      paymentIntent: capturedIntent,
      status: capturedIntent.status,
    };
  }

  // Cancel an authorized payment intent (for refunds/disputes before capture)
  async cancelPaymentIntent(paymentIntentId: string, reason?: string) {
    const stripe = await getUncachableStripeClient();
    
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    
    // Can only cancel if not yet captured
    if (paymentIntent.status === 'requires_capture') {
      const canceledIntent = await stripe.paymentIntents.cancel(paymentIntentId, {
        cancellation_reason: 'requested_by_customer',
      });
      
      console.log(`[Stripe] Canceled payment ${paymentIntentId}, status: ${canceledIntent.status}`);
      
      return {
        success: true,
        paymentIntent: canceledIntent,
        status: canceledIntent.status,
      };
    }
    
    throw new Error(`Cannot cancel payment: status is ${paymentIntent.status}`);
  }

  // Create a refund for dispute resolution (after capture)
  async createRefund(paymentIntentId: string, amountCents: number, reason?: string) {
    const stripe = await getUncachableStripeClient();
    
    const refund = await stripe.refunds.create({
      payment_intent: paymentIntentId,
      amount: amountCents,
      reason: 'requested_by_customer',
      metadata: {
        reason: reason || 'Dispute resolution',
        resolvedAt: new Date().toISOString(),
      },
    });

    return refund;
  }

  // Get refund details
  async getRefund(refundId: string) {
    const stripe = await getUncachableStripeClient();
    return await stripe.refunds.retrieve(refundId);
  }

  // Get payment intent status
  async getPaymentIntentStatus(paymentIntentId: string) {
    const stripe = await getUncachableStripeClient();
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    return {
      id: paymentIntent.id,
      status: paymentIntent.status,
      amount: paymentIntent.amount,
      captureMethod: paymentIntent.capture_method,
    };
  }
}

export const stripeService = new StripeService();
