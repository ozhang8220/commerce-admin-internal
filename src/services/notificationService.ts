import {
  NotificationPayload,
  NotificationResult,
  NotificationChannel,
  NotificationPreference,
  NotificationServiceConfig,
} from '../types';
import { retryWithBackoff } from '../utils/retryWithBackoff';

/**
 * Service for sending notifications across channels (email, SMS, push).
 * Wraps external delivery APIs with retry logic, preference checking,
 * and quiet-hours enforcement.
 *
 * In production, the API client is injected. For testing, use the
 * mockApiClient from tests/helpers/.
 */

export interface ApiClient {
  post<T>(url: string, body: unknown): Promise<T>;
}

interface DeliveryResponse {
  messageId: string;
  status: 'accepted' | 'rejected';
  error?: string;
}

const DEFAULT_CONFIG: NotificationServiceConfig = {
  maxRetries: 3,
  baseDelayMs: 500,
  emailEndpoint: '/api/notifications/email',
  smsEndpoint: '/api/notifications/sms',
  pushEndpoint: '/api/notifications/push',
};

export class NotificationService {
  private client: ApiClient;
  private config: NotificationServiceConfig;

  constructor(client: ApiClient, config?: Partial<NotificationServiceConfig>) {
    this.client = client;
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Sends a notification, respecting user preferences and quiet hours.
   * Returns the result including delivery status and attempt count.
   */
  async send(
    payload: NotificationPayload,
    preferences: NotificationPreference[]
  ): Promise<NotificationResult> {
    // Check if user has opted into this channel for this category
    const pref = preferences.find((p) => p.category === payload.category);

    if (!pref || !pref.enabled) {
      return {
        success: false,
        channel: payload.channel,
        error: `Notifications disabled for category: ${payload.category}`,
        retryable: false,
        attemptCount: 0,
      };
    }

    if (!pref.channels.includes(payload.channel)) {
      return {
        success: false,
        channel: payload.channel,
        error: `Channel ${payload.channel} not enabled for ${payload.category}`,
        retryable: false,
        attemptCount: 0,
      };
    }

    // Check quiet hours
    if (this.isInQuietHours(pref)) {
      return {
        success: false,
        channel: payload.channel,
        error: 'Suppressed: quiet hours active',
        retryable: false,
        attemptCount: 0,
      };
    }

    // Route to the appropriate channel endpoint
    const endpoint = this.getEndpointForChannel(payload.channel);

    try {
      const result = await retryWithBackoff(
        () => this.client.post<DeliveryResponse>(endpoint, payload),
        {
          maxRetries: this.config.maxRetries,
          baseDelayMs: this.config.baseDelayMs,
          isRetryable: (error) => this.isRetryableError(error),
          onRetry: (attempt, error) => {
            console.warn(
              `[NotificationService] Retry attempt ${attempt} for ${payload.channel}:`,
              error instanceof Error ? error.message : error
            );
          },
        }
      );

      const response = result.data;

      if (response.status === 'rejected') {
        return {
          success: false,
          channel: payload.channel,
          error: response.error || 'Delivery rejected by provider',
          retryable: false,
          attemptCount: result.attempts,
        };
      }

      return {
        success: true,
        messageId: response.messageId,
        channel: payload.channel,
        attemptCount: result.attempts,
      };
    } catch (error) {
      return {
        success: false,
        channel: payload.channel,
        error: error instanceof Error ? error.message : 'Unknown delivery error',
        retryable: true,
        attemptCount: this.config.maxRetries + 1,
      };
    }
  }

  /**
   * Sends a notification to all enabled channels for the given category.
   * Returns results for each channel attempted.
   */
  async sendToAllChannels(
    payload: Omit<NotificationPayload, 'channel'>,
    preferences: NotificationPreference[]
  ): Promise<NotificationResult[]> {
    const pref = preferences.find((p) => p.category === payload.category);

    if (!pref || !pref.enabled) {
      return [];
    }

    const results = await Promise.allSettled(
      pref.channels.map((channel) =>
        this.send({ ...payload, channel }, preferences)
      )
    );

    return results.map((result, index) => {
      if (result.status === 'fulfilled') {
        return result.value;
      }
      return {
        success: false,
        channel: pref.channels[index],
        error: result.reason?.message || 'Unexpected error',
        retryable: true,
        attemptCount: 0,
      };
    });
  }

  /**
   * Validates a notification payload before sending.
   * Returns an array of validation error messages (empty = valid).
   */
  validatePayload(payload: NotificationPayload): string[] {
    const errors: string[] = [];

    if (!payload.recipientId?.trim()) {
      errors.push('recipientId is required');
    }

    if (!payload.recipientEmail?.trim()) {
      errors.push('recipientEmail is required');
    } else if (!payload.recipientEmail.includes('@')) {
      errors.push('recipientEmail is not valid');
    }

    if (payload.channel === 'sms' && !payload.recipientPhone?.trim()) {
      errors.push('recipientPhone is required for SMS notifications');
    }

    if (!payload.subject?.trim()) {
      errors.push('subject is required');
    }

    if (!payload.body?.trim()) {
      errors.push('body is required');
    }

    if (payload.subject && payload.subject.length > 200) {
      errors.push('subject must be 200 characters or fewer');
    }

    return errors;
  }

  // --- Private helpers ---

  private getEndpointForChannel(channel: NotificationChannel): string {
    switch (channel) {
      case 'email':
        return this.config.emailEndpoint;
      case 'sms':
        return this.config.smsEndpoint;
      case 'push':
        return this.config.pushEndpoint;
      case 'in_app':
        // In-app notifications go through a different path
        return '/api/notifications/in-app';
      default:
        throw new Error(`Unsupported notification channel: ${channel}`);
    }
  }

  private isRetryableError(error: unknown): boolean {
    if (error instanceof Error) {
      // Network errors and 5xx are retryable
      if (error.message.includes('ECONNREFUSED') || error.message.includes('ETIMEDOUT')) {
        return true;
      }
      if (error.message.includes('500') || error.message.includes('502') || error.message.includes('503')) {
        return true;
      }
      // 4xx errors are not retryable
      if (error.message.includes('400') || error.message.includes('401') || error.message.includes('403')) {
        return false;
      }
    }
    return true;
  }

  private isInQuietHours(pref: NotificationPreference): boolean {
    if (!pref.quietHoursStart || !pref.quietHoursEnd) {
      return false;
    }

    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const [startH, startM] = pref.quietHoursStart.split(':').map(Number);
    const [endH, endM] = pref.quietHoursEnd.split(':').map(Number);

    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;

    // Handle overnight quiet hours (e.g., 22:00 - 08:00)
    if (startMinutes > endMinutes) {
      return currentMinutes >= startMinutes || currentMinutes < endMinutes;
    }

    return currentMinutes >= startMinutes && currentMinutes < endMinutes;
  }
}
