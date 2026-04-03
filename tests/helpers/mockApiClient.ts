/**
 * Mock API client for testing services that make external calls.
 * Follows the ApiClient interface from notificationService.
 *
 * Usage:
 *   const client = createMockApiClient();
 *   client.mockResponse('/api/notifications/email', { messageId: '123', status: 'accepted' });
 *   const service = new NotificationService(client);
 */

import { ApiClient } from '../../src/services/notificationService';

interface MockCall {
  url: string;
  body: unknown;
  timestamp: number;
}

interface MockApiClientInstance extends ApiClient {
  /** Register a response for a specific URL */
  mockResponse: (url: string, response: unknown) => void;
  /** Register an error for a specific URL */
  mockError: (url: string, error: Error) => void;
  /** Get all recorded calls */
  getCalls: () => MockCall[];
  /** Get calls to a specific URL */
  getCallsTo: (url: string) => MockCall[];
  /** Reset all mocks and recorded calls */
  reset: () => void;
}

export function createMockApiClient(): MockApiClientInstance {
  const responses = new Map<string, unknown>();
  const errors = new Map<string, Error>();
  const calls: MockCall[] = [];

  return {
    async post<T>(url: string, body: unknown): Promise<T> {
      calls.push({ url, body, timestamp: Date.now() });

      if (errors.has(url)) {
        throw errors.get(url)!;
      }

      if (responses.has(url)) {
        return responses.get(url) as T;
      }

      throw new Error(`No mock configured for POST ${url}`);
    },

    mockResponse(url: string, response: unknown) {
      responses.set(url, response);
      errors.delete(url);
    },

    mockError(url: string, error: Error) {
      errors.set(url, error);
      responses.delete(url);
    },

    getCalls() {
      return [...calls];
    },

    getCallsTo(url: string) {
      return calls.filter((call) => call.url === url);
    },

    reset() {
      responses.clear();
      errors.clear();
      calls.length = 0;
    },
  };
}
