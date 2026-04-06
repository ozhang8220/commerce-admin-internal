import { describe, it, expect } from 'vitest';
import {
  isPromotionActive,
  evaluatePromotions,
} from '../../src/services/promotionEngine';
import { createPromotionRule, createPromoContext } from '../helpers/testFactories';
import { EXPIRED_PROMO, SUMMER_WAREHOUSE_SALE } from '../fixtures/promotions';

/**
 * Promotion engine tests.
 *
 * Currently only covers basic activation checks. This is the highest-value
 * module in the repo for additional test coverage — see COVERAGE_NOTES.md.
 */

const NOW = '2024-06-15T12:00:00Z';

describe('promotionEngine', () => {
  describe('isPromotionActive', () => {
    it('returns true for a rule within its date window', () => {
      const rule = createPromotionRule({
        startsAt: '2024-01-01T00:00:00Z',
        expiresAt: '2024-12-31T23:59:59Z',
      });
      expect(isPromotionActive(rule, NOW)).toBe(true);
    });

    it('returns false for an expired rule', () => {
      expect(isPromotionActive(EXPIRED_PROMO, NOW)).toBe(false);
    });

    it('returns false for a future rule', () => {
      const rule = createPromotionRule({
        startsAt: '2025-01-01T00:00:00Z',
      });
      expect(isPromotionActive(rule, NOW)).toBe(false);
    });
  });

  describe('evaluatePromotions', () => {
    it('returns empty array when no rules match', () => {
      const context = createPromoContext();
      const result = evaluatePromotions([EXPIRED_PROMO], context);
      expect(result).toHaveLength(0);
    });

    it('applies a matching percentage promotion', () => {
      const context = createPromoContext({
        subtotal: 150,
        channel: 'warehouse',
      });
      const result = evaluatePromotions([SUMMER_WAREHOUSE_SALE], context);
      expect(result).toHaveLength(1);
      expect(result[0].discountAmount).toBeGreaterThan(0);
    });
  });

  // ──────────────────────────────────────────────────────────────────
  // COVERAGE GAP: The following areas have NO test coverage yet:
  //
  // - meetsEligibility() — member tier restrictions, channel restrictions,
  //   min subtotal, min quantity, min membership days, category exclusions
  //
  // - calculateDiscount() — percentage on line items, fixed_amount,
  //   bulk_price tier pricing, BOGO logic, max discount cap enforcement
  //
  // - evaluatePromotions() — stacking vs non-stacking behavior, priority
  //   ordering, multiple promotions interacting, maxed-out redemptions
  //
  // - applyRewardCertificate() — partial application, zero balance,
  //   certificate exceeding remaining total
  //
  // - Edge cases: non-promo-eligible items, empty carts, inactive members
  // ──────────────────────────────────────────────────────────────────
});
