import { describe, it, expect } from 'vitest';
import {
  parseExternalStatus,
  deriveFulfillmentStatus,
  getLatestShippingEvent,
  isValidTransition,
  buildOrderStatusSummary,
} from '../../src/utils/orderStatusParser';
import { SHIPPING_EVENTS_OUT_OF_ORDER } from '../fixtures/orders';

describe('orderStatusParser', () => {
  describe('parseExternalStatus', () => {
    it('maps common shipped statuses', () => {
      expect(parseExternalStatus('shipped')).toBe('shipped');
      expect(parseExternalStatus('SHIPPED')).toBe('shipped');
      expect(parseExternalStatus('in_transit')).toBe('shipped');
    });

    it('maps delivered statuses', () => {
      expect(parseExternalStatus('delivered')).toBe('delivered');
      expect(parseExternalStatus('completed')).toBe('delivered');
    });

    it('maps cancelled statuses including American spelling', () => {
      expect(parseExternalStatus('cancelled')).toBe('cancelled');
      expect(parseExternalStatus('canceled')).toBe('cancelled');
    });

    it('returns pending for empty input', () => {
      expect(parseExternalStatus('')).toBe('pending');
    });

    // NOTE: No tests for:
    // - whitespace-padded strings ("  shipped  ")
    // - provider-prefixed statuses ("order_shipped", "fulfillment_delivered")
    // - completely unknown statuses
    // - null/undefined edge cases
    // - normalized form matching (e.g., "In-Transit" with hyphens)
  });

  describe('deriveFulfillmentStatus', () => {
    it('returns fulfilled when all items are fulfilled', () => {
      const items = [
        { quantity: 2, fulfilledQuantity: 2, requiresShipping: true },
        { quantity: 1, fulfilledQuantity: 1, requiresShipping: true },
      ];
      expect(deriveFulfillmentStatus(items)).toBe('fulfilled');
    });

    it('returns unfulfilled when nothing is fulfilled', () => {
      const items = [
        { quantity: 2, fulfilledQuantity: 0, requiresShipping: true },
      ];
      expect(deriveFulfillmentStatus(items)).toBe('unfulfilled');
    });

    // NOTE: No tests for:
    // - partially_fulfilled state
    // - digital-only orders (requiresShipping: false)
    // - mixed physical and digital items
    // - empty line items array
  });

  describe('getLatestShippingEvent', () => {
    it('returns the most recent event', () => {
      const latest = getLatestShippingEvent(SHIPPING_EVENTS_OUT_OF_ORDER);
      expect(latest?.status).toBe('delivered');
      expect(latest?.location).toBe('Customer Address, OR');
    });

    it('returns null for empty events', () => {
      expect(getLatestShippingEvent([])).toBeNull();
    });

    // NOTE: No tests for:
    // - events with invalid timestamps
    // - single event arrays
    // - null input
  });

  describe('isValidTransition', () => {
    it('allows pending -> confirmed', () => {
      expect(isValidTransition('pending', 'confirmed')).toBe(true);
    });

    it('blocks delivered -> pending', () => {
      expect(isValidTransition('delivered', 'pending')).toBe(false);
    });

    // NOTE: No tests for:
    // - same status -> same status
    // - all valid transition paths
    // - on_hold transitions
    // - failed state transitions
  });

  // NOTE: buildOrderStatusSummary has NO tests at all
});
