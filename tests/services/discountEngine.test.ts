import { describe, it, expect, beforeEach } from 'vitest';
import {
  isRuleActive,
  meetsConditions,
  calculateDiscountAmount,
  evaluateDiscounts,
} from '../../src/services/discountEngine';
import {
  createDiscountRule,
  createDiscountContext,
  resetIdCounter,
} from '../helpers/testFactories';
import {
  PERCENTAGE_DISCOUNT,
  FIXED_AMOUNT_DISCOUNT,
  EXPIRED_DISCOUNT,
  MAX_USAGE_DISCOUNT,
  PRODUCT_SPECIFIC_DISCOUNT,
  BUY_X_GET_Y_DISCOUNT,
  FREE_SHIPPING_DISCOUNT,
} from '../fixtures/discounts';

beforeEach(() => {
  resetIdCounter();
});

// ---------------------------------------------------------------------------
// isRuleActive
// ---------------------------------------------------------------------------
describe('isRuleActive', () => {
  it('returns true when current time is within the date window', () => {
    expect(isRuleActive(PERCENTAGE_DISCOUNT, '2024-07-15T12:00:00Z')).toBe(true);
  });

  it('returns false when current time is before startsAt', () => {
    expect(isRuleActive(PERCENTAGE_DISCOUNT, '2024-05-31T23:59:59Z')).toBe(false);
  });

  it('returns false when current time is after expiresAt', () => {
    expect(isRuleActive(EXPIRED_DISCOUNT, '2024-06-15T00:00:00Z')).toBe(false);
  });

  it('returns true when rule has no expiresAt and timestamp is after startsAt', () => {
    expect(isRuleActive(FIXED_AMOUNT_DISCOUNT, '2099-01-01T00:00:00Z')).toBe(true);
  });

  it('returns false when currentUsageCount equals maxUsageCount', () => {
    expect(isRuleActive(MAX_USAGE_DISCOUNT, '2024-06-15T00:00:00Z')).toBe(false);
  });

  it('returns true when currentUsageCount is below maxUsageCount', () => {
    const rule = createDiscountRule({
      currentUsageCount: 9,
      maxUsageCount: 10,
      startsAt: '2024-01-01T00:00:00Z',
    });
    expect(isRuleActive(rule, '2024-06-15T00:00:00Z')).toBe(true);
  });

  it('returns true when maxUsageCount is undefined (unlimited)', () => {
    const rule = createDiscountRule({
      currentUsageCount: 999,
      maxUsageCount: undefined,
      startsAt: '2024-01-01T00:00:00Z',
    });
    expect(isRuleActive(rule, '2024-06-15T00:00:00Z')).toBe(true);
  });

  it('returns false for an invalid currentTimestamp', () => {
    expect(isRuleActive(PERCENTAGE_DISCOUNT, 'not-a-date')).toBe(false);
  });

  it('returns false for an invalid startsAt on the rule', () => {
    const rule = createDiscountRule({ startsAt: 'bad-date' });
    expect(isRuleActive(rule, '2024-06-15T00:00:00Z')).toBe(false);
  });

  it('returns false for an invalid expiresAt on the rule', () => {
    const rule = createDiscountRule({
      startsAt: '2024-01-01T00:00:00Z',
      expiresAt: 'bad-date',
    });
    expect(isRuleActive(rule, '2024-06-15T00:00:00Z')).toBe(false);
  });

  it('returns true exactly at the startsAt boundary', () => {
    const rule = createDiscountRule({ startsAt: '2024-06-01T00:00:00Z' });
    expect(isRuleActive(rule, '2024-06-01T00:00:00Z')).toBe(true);
  });

  it('returns true exactly at the expiresAt boundary', () => {
    const rule = createDiscountRule({
      startsAt: '2024-01-01T00:00:00Z',
      expiresAt: '2024-12-31T23:59:59Z',
    });
    expect(isRuleActive(rule, '2024-12-31T23:59:59Z')).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// meetsConditions
// ---------------------------------------------------------------------------
describe('meetsConditions', () => {
  it('returns true when there are no conditions', () => {
    const rule = createDiscountRule({ conditions: {} });
    const ctx = createDiscountContext();
    expect(meetsConditions(rule, ctx)).toBe(true);
  });

  describe('minSubtotal', () => {
    it('fails when subtotal is below threshold', () => {
      const rule = createDiscountRule({ conditions: { minSubtotal: 100 } });
      const ctx = createDiscountContext({ subtotal: 99.99 });
      expect(meetsConditions(rule, ctx)).toBe(false);
    });

    it('passes when subtotal exactly equals threshold', () => {
      const rule = createDiscountRule({ conditions: { minSubtotal: 100 } });
      const ctx = createDiscountContext({ subtotal: 100 });
      expect(meetsConditions(rule, ctx)).toBe(true);
    });
  });

  describe('minQuantity', () => {
    it('fails when total quantity across line items is below threshold', () => {
      const rule = createDiscountRule({ conditions: { minQuantity: 5 } });
      const ctx = createDiscountContext({
        lineItems: [
          { id: 'li_1', productId: 'p1', collectionSlugs: [], quantity: 2, unitPrice: 10 },
          { id: 'li_2', productId: 'p2', collectionSlugs: [], quantity: 2, unitPrice: 10 },
        ],
      });
      expect(meetsConditions(rule, ctx)).toBe(false);
    });

    it('passes when total quantity meets threshold across multiple items', () => {
      const rule = createDiscountRule({ conditions: { minQuantity: 4 } });
      const ctx = createDiscountContext({
        lineItems: [
          { id: 'li_1', productId: 'p1', collectionSlugs: [], quantity: 2, unitPrice: 10 },
          { id: 'li_2', productId: 'p2', collectionSlugs: [], quantity: 2, unitPrice: 10 },
        ],
      });
      expect(meetsConditions(rule, ctx)).toBe(true);
    });
  });

  describe('productIds', () => {
    it('fails when no line item product matches', () => {
      const rule = createDiscountRule({ conditions: { productIds: ['prod_abc'] } });
      const ctx = createDiscountContext({
        lineItems: [
          { id: 'li_1', productId: 'prod_xyz', collectionSlugs: [], quantity: 1, unitPrice: 10 },
        ],
      });
      expect(meetsConditions(rule, ctx)).toBe(false);
    });

    it('passes when at least one line item product matches', () => {
      const rule = createDiscountRule({ conditions: { productIds: ['prod_abc', 'prod_def'] } });
      const ctx = createDiscountContext({
        lineItems: [
          { id: 'li_1', productId: 'prod_def', collectionSlugs: [], quantity: 1, unitPrice: 10 },
        ],
      });
      expect(meetsConditions(rule, ctx)).toBe(true);
    });

    it('is ignored when productIds is an empty array', () => {
      const rule = createDiscountRule({ conditions: { productIds: [] } });
      const ctx = createDiscountContext();
      expect(meetsConditions(rule, ctx)).toBe(true);
    });
  });

  describe('collectionSlugs', () => {
    it('fails when no line item belongs to a required collection', () => {
      const rule = createDiscountRule({ conditions: { collectionSlugs: ['vip-only'] } });
      const ctx = createDiscountContext({
        lineItems: [
          { id: 'li_1', productId: 'p1', collectionSlugs: ['new-arrivals'], quantity: 1, unitPrice: 10 },
        ],
      });
      expect(meetsConditions(rule, ctx)).toBe(false);
    });

    it('passes when at least one line item belongs to a required collection', () => {
      const rule = createDiscountRule({ conditions: { collectionSlugs: ['vip-only'] } });
      const ctx = createDiscountContext({
        lineItems: [
          { id: 'li_1', productId: 'p1', collectionSlugs: ['new-arrivals', 'vip-only'], quantity: 1, unitPrice: 10 },
        ],
      });
      expect(meetsConditions(rule, ctx)).toBe(true);
    });
  });

  describe('minOrderCount', () => {
    it('fails when customer has fewer orders than required', () => {
      const rule = createDiscountRule({ conditions: { minOrderCount: 5 } });
      const ctx = createDiscountContext({ customerOrderCount: 4 });
      expect(meetsConditions(rule, ctx)).toBe(false);
    });

    it('passes when customer meets the minimum order count', () => {
      const rule = createDiscountRule({ conditions: { minOrderCount: 3 } });
      const ctx = createDiscountContext({ customerOrderCount: 3 });
      expect(meetsConditions(rule, ctx)).toBe(true);
    });
  });

  describe('customerEmailDomain', () => {
    it('fails when email domain does not match', () => {
      const rule = createDiscountRule({ conditions: { customerEmailDomain: 'company.com' } });
      const ctx = createDiscountContext({ customerEmail: 'user@gmail.com' });
      expect(meetsConditions(rule, ctx)).toBe(false);
    });

    it('passes when email domain matches', () => {
      const rule = createDiscountRule({ conditions: { customerEmailDomain: 'company.com' } });
      const ctx = createDiscountContext({ customerEmail: 'user@company.com' });
      expect(meetsConditions(rule, ctx)).toBe(true);
    });

    it('handles domain with leading @ in condition', () => {
      const rule = createDiscountRule({ conditions: { customerEmailDomain: '@company.com' } });
      const ctx = createDiscountContext({ customerEmail: 'user@company.com' });
      expect(meetsConditions(rule, ctx)).toBe(true);
    });

    it('matches case-insensitively', () => {
      const rule = createDiscountRule({ conditions: { customerEmailDomain: 'Company.COM' } });
      const ctx = createDiscountContext({ customerEmail: 'user@company.com' });
      expect(meetsConditions(rule, ctx)).toBe(true);
    });
  });

  it('requires ALL conditions to be met simultaneously', () => {
    const rule = createDiscountRule({
      conditions: { minSubtotal: 100, minQuantity: 3 },
    });
    // subtotal OK but quantity too low
    const ctx = createDiscountContext({
      subtotal: 150,
      lineItems: [
        { id: 'li_1', productId: 'p1', collectionSlugs: [], quantity: 2, unitPrice: 75 },
      ],
    });
    expect(meetsConditions(rule, ctx)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// calculateDiscountAmount
// ---------------------------------------------------------------------------
describe('calculateDiscountAmount', () => {
  describe('percentage — order scope', () => {
    it('calculates the correct percentage of the subtotal', () => {
      const rule = createDiscountRule({ type: 'percentage', scope: 'order', value: 20 });
      const ctx = createDiscountContext({ subtotal: 80 });
      expect(calculateDiscountAmount(rule, ctx).amount).toBe(16);
    });

    it('rounds to two decimal places', () => {
      const rule = createDiscountRule({ type: 'percentage', scope: 'order', value: 15 });
      // 33.33 * 0.15 = 4.9995 → should round to 5.00
      const ctx = createDiscountContext({ subtotal: 33.33 });
      expect(calculateDiscountAmount(rule, ctx).amount).toBe(5);
    });
  });

  describe('percentage — line_item scope', () => {
    it('applies only to qualifying product items', () => {
      const rule = createDiscountRule({
        type: 'percentage',
        scope: 'line_item',
        value: 10,
        conditions: { productIds: ['prod_a'] },
      });
      const ctx = createDiscountContext({
        subtotal: 150,
        lineItems: [
          { id: 'li_1', productId: 'prod_a', collectionSlugs: [], quantity: 2, unitPrice: 25 },
          { id: 'li_2', productId: 'prod_b', collectionSlugs: [], quantity: 1, unitPrice: 100 },
        ],
      });
      const result = calculateDiscountAmount(rule, ctx);
      // 10% of (2 × 25) = 5
      expect(result.amount).toBe(5);
      expect(result.appliedToLineItemIds).toEqual(['li_1']);
    });

    it('applies to all items when no product/collection filter exists', () => {
      const rule = createDiscountRule({
        type: 'percentage',
        scope: 'line_item',
        value: 50,
        conditions: {},
      });
      const ctx = createDiscountContext({
        subtotal: 100,
        lineItems: [
          { id: 'li_1', productId: 'p1', collectionSlugs: [], quantity: 1, unitPrice: 40 },
          { id: 'li_2', productId: 'p2', collectionSlugs: [], quantity: 1, unitPrice: 60 },
        ],
      });
      const result = calculateDiscountAmount(rule, ctx);
      expect(result.amount).toBe(50);
      expect(result.appliedToLineItemIds).toEqual(['li_1', 'li_2']);
    });
  });

  describe('fixed_amount', () => {
    it('returns the fixed value when it is less than subtotal', () => {
      const rule = createDiscountRule({ type: 'fixed_amount', value: 15 });
      const ctx = createDiscountContext({ subtotal: 100 });
      expect(calculateDiscountAmount(rule, ctx).amount).toBe(15);
    });

    it('caps the discount at the subtotal so it never goes negative', () => {
      const rule = createDiscountRule({ type: 'fixed_amount', value: 200 });
      const ctx = createDiscountContext({ subtotal: 50 });
      expect(calculateDiscountAmount(rule, ctx).amount).toBe(50);
    });
  });

  describe('buy_x_get_y', () => {
    it('discounts the cheapest qualifying item when 2+ items qualify', () => {
      const ctx = createDiscountContext({
        subtotal: 100,
        lineItems: [
          { id: 'li_exp', productId: 'p1', collectionSlugs: ['summer-sale'], quantity: 1, unitPrice: 60 },
          { id: 'li_cheap', productId: 'p2', collectionSlugs: ['summer-sale'], quantity: 1, unitPrice: 40 },
        ],
      });
      const result = calculateDiscountAmount(BUY_X_GET_Y_DISCOUNT, ctx);
      expect(result.amount).toBe(40);
      expect(result.appliedToLineItemIds).toEqual(['li_cheap']);
    });

    it('returns zero when fewer than 2 items qualify', () => {
      const ctx = createDiscountContext({
        subtotal: 60,
        lineItems: [
          { id: 'li_1', productId: 'p1', collectionSlugs: ['summer-sale'], quantity: 1, unitPrice: 60 },
        ],
      });
      expect(calculateDiscountAmount(BUY_X_GET_Y_DISCOUNT, ctx).amount).toBe(0);
    });

    it('applies partial BOGO when value is less than 100', () => {
      const rule = createDiscountRule({
        type: 'buy_x_get_y',
        scope: 'line_item',
        value: 50, // 50% off the cheapest
        conditions: {},
      });
      const ctx = createDiscountContext({
        subtotal: 100,
        lineItems: [
          { id: 'li_1', productId: 'p1', collectionSlugs: [], quantity: 1, unitPrice: 60 },
          { id: 'li_2', productId: 'p2', collectionSlugs: [], quantity: 1, unitPrice: 40 },
        ],
      });
      // 50% of cheapest (40) = 20
      expect(calculateDiscountAmount(rule, ctx).amount).toBe(20);
    });
  });

  describe('free_shipping', () => {
    it('returns zero amount (shipping handled separately in checkout)', () => {
      const ctx = createDiscountContext({ subtotal: 100 });
      const result = calculateDiscountAmount(FREE_SHIPPING_DISCOUNT, ctx);
      expect(result.amount).toBe(0);
    });
  });
});

// ---------------------------------------------------------------------------
// evaluateDiscounts (integration-level)
// ---------------------------------------------------------------------------
describe('evaluateDiscounts', () => {
  it('returns an empty array when no rules are active', () => {
    const ctx = createDiscountContext();
    expect(evaluateDiscounts([EXPIRED_DISCOUNT, MAX_USAGE_DISCOUNT], ctx)).toEqual([]);
  });

  it('returns an empty array when no rules meet conditions', () => {
    const rule = createDiscountRule({
      conditions: { minSubtotal: 500 },
      startsAt: '2024-01-01T00:00:00Z',
    });
    const ctx = createDiscountContext({ subtotal: 100, currentTimestamp: '2024-06-15T12:00:00Z' });
    expect(evaluateDiscounts([rule], ctx)).toEqual([]);
  });

  it('applies a single qualifying percentage rule', () => {
    const ctx = createDiscountContext({
      subtotal: 100,
      currentTimestamp: '2024-07-01T00:00:00Z',
    });
    const results = evaluateDiscounts([PERCENTAGE_DISCOUNT], ctx);
    expect(results).toHaveLength(1);
    expect(results[0].discountAmount).toBe(20); // 20% of 100
    expect(results[0].code).toBe('SUMMER20');
  });

  describe('stacking behavior', () => {
    it('applies only the highest-value non-stackable rule when multiple exist', () => {
      const highRule = createDiscountRule({
        id: 'high',
        code: 'BIG30',
        type: 'percentage',
        value: 30,
        stackable: false,
        startsAt: '2024-01-01T00:00:00Z',
        conditions: {},
      });
      const lowRule = createDiscountRule({
        id: 'low',
        code: 'SMALL10',
        type: 'percentage',
        value: 10,
        stackable: false,
        startsAt: '2024-01-01T00:00:00Z',
        conditions: {},
      });
      const ctx = createDiscountContext({ currentTimestamp: '2024-06-15T12:00:00Z' });
      const results = evaluateDiscounts([lowRule, highRule], ctx);
      expect(results).toHaveLength(1);
      expect(results[0].code).toBe('BIG30');
    });

    it('allows stackable rules alongside a non-stackable rule', () => {
      const nonStackable = createDiscountRule({
        id: 'ns',
        code: 'MAIN20',
        type: 'percentage',
        scope: 'order',
        value: 20,
        stackable: false,
        startsAt: '2024-01-01T00:00:00Z',
        conditions: {},
      });
      const stackable = createDiscountRule({
        id: 'st',
        code: 'EXTRA5',
        type: 'fixed_amount',
        scope: 'order',
        value: 5,
        stackable: true,
        startsAt: '2024-01-01T00:00:00Z',
        conditions: {},
      });
      const ctx = createDiscountContext({
        subtotal: 100,
        currentTimestamp: '2024-06-15T12:00:00Z',
      });
      const results = evaluateDiscounts([stackable, nonStackable], ctx);
      expect(results).toHaveLength(2);
      const codes = results.map((r) => r.code);
      expect(codes).toContain('MAIN20');
      expect(codes).toContain('EXTRA5');
    });

    it('stacks multiple stackable rules together', () => {
      const stackA = createDiscountRule({
        id: 'a',
        code: 'STACKA',
        type: 'fixed_amount',
        value: 10,
        stackable: true,
        startsAt: '2024-01-01T00:00:00Z',
        conditions: {},
      });
      const stackB = createDiscountRule({
        id: 'b',
        code: 'STACKB',
        type: 'fixed_amount',
        value: 7,
        stackable: true,
        startsAt: '2024-01-01T00:00:00Z',
        conditions: {},
      });
      const ctx = createDiscountContext({
        subtotal: 100,
        currentTimestamp: '2024-06-15T12:00:00Z',
      });
      const results = evaluateDiscounts([stackA, stackB], ctx);
      expect(results).toHaveLength(2);
      const total = results.reduce((s, r) => s + r.discountAmount, 0);
      expect(total).toBe(17);
    });
  });

  it('includes free_shipping with zero amount in the results', () => {
    const ctx = createDiscountContext({
      subtotal: 100,
      currentTimestamp: '2024-06-15T12:00:00Z',
    });
    const results = evaluateDiscounts([FREE_SHIPPING_DISCOUNT], ctx);
    expect(results).toHaveLength(1);
    expect(results[0].discountAmount).toBe(0);
    expect(results[0].reason).toContain('Free shipping');
  });

  it('excludes non-free-shipping rules that calculate to zero amount', () => {
    // BOGO with only one qualifying item → amount is 0 → should be excluded
    const rule = createDiscountRule({
      type: 'buy_x_get_y',
      scope: 'line_item',
      value: 100,
      stackable: false,
      startsAt: '2024-01-01T00:00:00Z',
      conditions: {},
    });
    const ctx = createDiscountContext({
      subtotal: 50,
      currentTimestamp: '2024-06-15T12:00:00Z',
      lineItems: [
        { id: 'li_1', productId: 'p1', collectionSlugs: [], quantity: 1, unitPrice: 50 },
      ],
    });
    expect(evaluateDiscounts([rule], ctx)).toEqual([]);
  });

  it('returns results sorted by discount amount descending', () => {
    const small = createDiscountRule({
      id: 'sm',
      code: 'SMALL',
      type: 'fixed_amount',
      value: 3,
      stackable: true,
      startsAt: '2024-01-01T00:00:00Z',
      conditions: {},
    });
    const big = createDiscountRule({
      id: 'bg',
      code: 'BIG',
      type: 'fixed_amount',
      value: 25,
      stackable: true,
      startsAt: '2024-01-01T00:00:00Z',
      conditions: {},
    });
    const ctx = createDiscountContext({
      subtotal: 100,
      currentTimestamp: '2024-06-15T12:00:00Z',
    });
    const results = evaluateDiscounts([small, big], ctx);
    expect(results[0].discountAmount).toBeGreaterThanOrEqual(results[1].discountAmount);
  });

  it('populates reason string with type label and code', () => {
    const rule = createDiscountRule({
      code: 'TESTCODE',
      type: 'percentage',
      scope: 'order',
      value: 15,
      stackable: false,
      startsAt: '2024-01-01T00:00:00Z',
      conditions: {},
    });
    const ctx = createDiscountContext({ currentTimestamp: '2024-06-15T12:00:00Z' });
    const results = evaluateDiscounts([rule], ctx);
    expect(results[0].reason).toBe('15% off (code: TESTCODE)');
  });

  it('filters out expired and over-limit rules alongside valid ones', () => {
    const validRule = createDiscountRule({
      id: 'valid',
      code: 'VALID',
      type: 'fixed_amount',
      value: 10,
      stackable: true,
      startsAt: '2024-01-01T00:00:00Z',
      conditions: {},
    });
    const ctx = createDiscountContext({ subtotal: 100, currentTimestamp: '2024-06-15T12:00:00Z' });
    const results = evaluateDiscounts(
      [EXPIRED_DISCOUNT, MAX_USAGE_DISCOUNT, validRule],
      ctx
    );
    expect(results).toHaveLength(1);
    expect(results[0].code).toBe('VALID');
  });

  it('uses fixture rules end-to-end with product-specific line-item discount', () => {
    const ctx = createDiscountContext({
      subtotal: 100,
      currentTimestamp: '2024-06-15T12:00:00Z',
      lineItems: [
        { id: 'li_1', productId: 'prod_tshirt', collectionSlugs: [], quantity: 3, unitPrice: 25 },
        { id: 'li_2', productId: 'prod_other', collectionSlugs: [], quantity: 1, unitPrice: 25 },
      ],
    });
    const results = evaluateDiscounts([PRODUCT_SPECIFIC_DISCOUNT], ctx);
    expect(results).toHaveLength(1);
    // 10% of (3 × 25) = 7.5
    expect(results[0].discountAmount).toBe(7.5);
    expect(results[0].appliedToLineItemIds).toEqual(['li_1']);
  });
});
