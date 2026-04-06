import { describe, it, expect } from 'vitest';
import { computeCheckoutPricing, CheckoutRequest } from '../../src/services/checkoutPricing';
import { createMember, createExecutiveMember, createCartItem, createRewardCertificate } from '../helpers/testFactories';
import { ACTIVE_GOLD_STAR, ACTIVE_EXECUTIVE, EXPIRED_MEMBER } from '../fixtures/members';
import { STACKABLE_COUPON, SUMMER_WAREHOUSE_SALE } from '../fixtures/promotions';

/**
 * Checkout pricing integration tests.
 *
 * Tests the full pricing pipeline. Has decent coverage for the happy path
 * but doesn't cover every edge case in the orchestration layer.
 */

const NOW = '2024-06-15T12:00:00Z';

function buildRequest(overrides?: Partial<CheckoutRequest>): CheckoutRequest {
  return {
    member: ACTIVE_GOLD_STAR,
    lineItems: [
      createCartItem({ unitPrice: 50.00, quantity: 2 }),
      createCartItem({ unitPrice: 25.00, quantity: 1 }),
    ],
    channel: 'warehouse',
    promotionRules: [],
    taxRate: 0.085,
    currentTimestamp: NOW,
    ...overrides,
  };
}

describe('checkoutPricing', () => {
  describe('computeCheckoutPricing', () => {
    it('computes subtotal correctly with no promotions', () => {
      const result = computeCheckoutPricing(buildRequest());

      expect(result.eligible).toBe(true);
      expect(result.subtotal).toBe(125.00);
      expect(result.totalDiscount).toBe(0);
      expect(result.taxAmount).toBeGreaterThan(0);
      expect(result.totalAmount).toBeGreaterThan(result.subtotal);
    });

    it('rejects expired members', () => {
      const result = computeCheckoutPricing(
        buildRequest({ member: EXPIRED_MEMBER })
      );

      expect(result.eligible).toBe(false);
      expect(result.totalAmount).toBe(0);
    });

    it('applies a percentage promotion and calculates tax on discounted amount', () => {
      const result = computeCheckoutPricing(
        buildRequest({
          promotionRules: [SUMMER_WAREHOUSE_SALE],
        })
      );

      expect(result.eligible).toBe(true);
      expect(result.totalDiscount).toBeGreaterThan(0);
      expect(result.promotionsApplied).toHaveLength(1);
      // Tax should be on the discounted subtotal
      const expectedSubAfterDiscount = result.subtotal - result.totalDiscount;
      expect(result.taxAmount).toBeCloseTo(expectedSubAfterDiscount * 0.085, 1);
    });

    it('applies reward certificate for executive members', () => {
      const cert = createRewardCertificate({ remainingBalance: 20.00 });
      const result = computeCheckoutPricing(
        buildRequest({
          member: ACTIVE_EXECUTIVE,
          rewardCertificate: cert,
        })
      );

      expect(result.eligible).toBe(true);
      expect(result.rewardCertificateApplied).toBe(20.00);
      // Total should be reduced by certificate amount (before tax recalc)
    });

    it('calculates reward earnings for executive members', () => {
      const result = computeCheckoutPricing(
        buildRequest({ member: ACTIVE_EXECUTIVE })
      );

      expect(result.eligible).toBe(true);
      expect(result.rewardEarned).toBeGreaterThan(0);
    });

    it('does not earn rewards for gold_star members', () => {
      const result = computeCheckoutPricing(buildRequest());

      expect(result.rewardEarned).toBe(0);
    });

    // NOTE: Missing tests for:
    // - multiple promotions stacking
    // - reward certificate exceeding remaining balance
    // - zero-item carts
    // - negative tax rates (should probably be rejected)
  });
});
