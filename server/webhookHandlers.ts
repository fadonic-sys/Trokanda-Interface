import { getStripeSync, getUncachableStripeClient } from './stripeClient';
import { stripeService } from './stripeService';

export class WebhookHandlers {
  static async processWebhook(payload: Buffer, signature: string, uuid: string): Promise<void> {
    if (!Buffer.isBuffer(payload)) {
      throw new Error(
        'STRIPE WEBHOOK ERROR: Payload must be a Buffer. ' +
        'Received type: ' + typeof payload + '. ' +
        'This usually means express.json() parsed the body before reaching this handler. ' +
        'FIX: Ensure webhook route is registered BEFORE app.use(express.json()).'
      );
    }

    // First, let stripe-replit-sync process the webhook for data sync
    const sync = await getStripeSync();
    await sync.processWebhook(payload, signature, uuid);

    // Then, handle our custom business logic
    try {
      const stripe = await getUncachableStripeClient();
      const event = JSON.parse(payload.toString());

      console.log(`[webhook] Processing event: ${event.type}`);

      switch (event.type) {
        case 'payment_intent.succeeded':
          console.log('[webhook] Payment succeeded, creating transaction...');
          await stripeService.handlePaymentSucceeded(event.data.object);
          break;

        case 'payment_intent.payment_failed':
          console.log('[webhook] Payment failed:', event.data.object.id);
          break;

        case 'account.updated':
          console.log('[webhook] Stripe Connect account updated:', event.data.object.id);
          await stripeService.handleAccountUpdated(event.data.object);
          break;

        case 'transfer.created':
          console.log('[webhook] Transfer created:', event.data.object.id);
          await stripeService.handleTransferCreated(event.data.object);
          break;

        case 'transfer.reversed':
          console.log('[webhook] Transfer reversed:', event.data.object.id);
          await stripeService.handleTransferReversed(event.data.object);
          break;

        default:
          console.log(`[webhook] Unhandled event type: ${event.type}`);
      }
    } catch (error) {
      console.error('[webhook] Error processing custom logic:', error);
      // Don't throw - we already processed via stripe-replit-sync
    }
  }
}
