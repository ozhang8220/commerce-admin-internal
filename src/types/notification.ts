export type NotificationChannel = 'email' | 'sms' | 'push' | 'in_app';

export type NotificationCategory =
  | 'order_update'
  | 'shipping_update'
  | 'promotion'
  | 'account_alert'
  | 'inventory_alert'
  | 'review_request';

export interface NotificationPreference {
  category: NotificationCategory;
  channels: NotificationChannel[];
  enabled: boolean;
  /** Quiet hours — if set, suppress during these times (24h format) */
  quietHoursStart?: string; // e.g. "22:00"
  quietHoursEnd?: string;   // e.g. "08:00"
}

export interface NotificationPayload {
  recipientId: string;
  recipientEmail: string;
  recipientPhone?: string;
  category: NotificationCategory;
  channel: NotificationChannel;
  subject: string;
  body: string;
  metadata?: Record<string, unknown>;
  scheduledAt?: string;
  priority: 'low' | 'normal' | 'high' | 'critical';
}

export interface NotificationResult {
  success: boolean;
  messageId?: string;
  channel: NotificationChannel;
  error?: string;
  retryable?: boolean;
  attemptCount: number;
}

export interface NotificationServiceConfig {
  maxRetries: number;
  baseDelayMs: number;
  emailEndpoint: string;
  smsEndpoint: string;
  pushEndpoint: string;
}
