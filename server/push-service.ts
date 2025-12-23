import webpush from 'web-push';
import { storage } from './storage';

const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || '';
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || '';
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:contact@trokanda.com';

let isConfigured = false;

if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
  try {
    webpush.setVapidDetails(
      VAPID_SUBJECT,
      VAPID_PUBLIC_KEY,
      VAPID_PRIVATE_KEY
    );
    isConfigured = true;
    console.log('[push] Web push notifications configured');
  } catch (error) {
    console.error('[push] Failed to configure web push:', error);
  }
} else {
  console.log('[push] VAPID keys not configured - push notifications disabled');
}

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  notificationId?: string;
  tag?: string;
  renotify?: boolean;
  actions?: Array<{ action: string; title: string }>;
}

export function getVapidPublicKey(): string {
  return VAPID_PUBLIC_KEY;
}

export function isPushConfigured(): boolean {
  return isConfigured;
}

export function generateVapidKeys(): { publicKey: string; privateKey: string } {
  return webpush.generateVAPIDKeys();
}

export async function sendPushNotification(
  userId: string,
  payload: PushPayload
): Promise<{ success: number; failed: number }> {
  if (!isConfigured) {
    console.log('[push] Push not configured, skipping notification');
    return { success: 0, failed: 0 };
  }

  const subscriptions = await storage.getPushSubscriptionsByUser(userId);
  
  if (subscriptions.length === 0) {
    return { success: 0, failed: 0 };
  }

  let success = 0;
  let failed = 0;

  for (const sub of subscriptions) {
    try {
      const pushSubscription = {
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth,
        },
      };

      await webpush.sendNotification(
        pushSubscription,
        JSON.stringify(payload)
      );
      success++;
    } catch (error: any) {
      console.error(`[push] Failed to send push to ${sub.endpoint}:`, error.message);
      
      if (error.statusCode === 404 || error.statusCode === 410) {
        await storage.deactivatePushSubscription(sub.endpoint);
        console.log(`[push] Deactivated expired subscription: ${sub.endpoint.slice(0, 50)}...`);
      }
      failed++;
    }
  }

  return { success, failed };
}

export async function sendPushToMultipleUsers(
  userIds: string[],
  payload: PushPayload
): Promise<{ success: number; failed: number }> {
  let totalSuccess = 0;
  let totalFailed = 0;

  for (const userId of userIds) {
    const result = await sendPushNotification(userId, payload);
    totalSuccess += result.success;
    totalFailed += result.failed;
  }

  return { success: totalSuccess, failed: totalFailed };
}

export type NotificationType = 
  | 'new_message'
  | 'listing_sold'
  | 'document_verified'
  | 'document_rejected'
  | 'transaction_status'
  | 'review_received'
  | 'dispute_update'
  | 'wallet_credit'
  | 'withdrawal_processed';

export function getNotificationPayload(type: NotificationType, data: Record<string, any>): PushPayload {
  switch (type) {
    case 'new_message':
      return {
        title: 'Nouveau message',
        body: data.senderName ? `${data.senderName} vous a envoyé un message` : 'Vous avez reçu un nouveau message',
        url: `/messagerie?conversation=${data.listingId}`,
        tag: `message-${data.listingId}`,
        renotify: true,
      };

    case 'listing_sold':
      return {
        title: 'Annonce vendue',
        body: `Votre annonce "${data.listingTitle}" a été vendue`,
        url: `/dashboard`,
        tag: `sold-${data.listingId}`,
      };

    case 'document_verified':
      return {
        title: 'Document vérifié',
        body: `Votre document pour "${data.listingTitle}" a été validé`,
        url: `/transactions/${data.transactionId}`,
        tag: `doc-${data.transactionId}`,
      };

    case 'document_rejected':
      return {
        title: 'Document refusé',
        body: `Le document pour "${data.listingTitle}" a été refusé`,
        url: `/transactions/${data.transactionId}`,
        tag: `doc-${data.transactionId}`,
      };

    case 'transaction_status':
      return {
        title: 'Mise à jour de transaction',
        body: data.message || 'Le statut de votre transaction a changé',
        url: `/transactions/${data.transactionId}`,
        tag: `tx-${data.transactionId}`,
      };

    case 'review_received':
      return {
        title: 'Nouvel avis',
        body: `Vous avez reçu un avis ${data.rating ? `(${data.rating}/5)` : ''}`,
        url: `/profile`,
        tag: `review-${data.reviewId}`,
      };

    case 'dispute_update':
      return {
        title: 'Mise à jour du litige',
        body: data.message || 'Votre litige a été mis à jour',
        url: `/transactions/${data.transactionId}`,
        tag: `dispute-${data.disputeId}`,
      };

    case 'wallet_credit':
      return {
        title: 'Crédit reçu',
        body: `${data.amount} EUR ont été crédités sur votre portefeuille`,
        url: `/wallet`,
        tag: 'wallet-credit',
      };

    case 'withdrawal_processed':
      return {
        title: data.status === 'completed' ? 'Retrait effectué' : 'Retrait refusé',
        body: data.status === 'completed' 
          ? `Votre retrait de ${data.amount} EUR a été effectué`
          : `Votre demande de retrait a été refusée`,
        url: `/wallet`,
        tag: 'withdrawal',
      };

    default:
      return {
        title: 'TROKANDA',
        body: 'Vous avez une nouvelle notification',
        url: '/',
      };
  }
}
