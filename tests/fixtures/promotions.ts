/**
 * Fixed promotion rule fixtures for deterministic tests.
 *
 * These represent common real-world promotion patterns in a
 * warehouse retail setting.
 */

import { PromotionRule } from '../../src/types';

/** 15% off everything — warehouse only, active in summer 2024 */
export const SUMMER_WAREHOUSE_SALE: PromotionRule = {
  id: 'promo_summer_wh',
  name: 'Summer Warehouse Savings',
  type: 'percentage',
  value: 15,
  conditions: {
    channel: 'warehouse',
    minSubtotal: 50,
  },
  stackable: false,
  priority: 20,
  currentRedemptions: 450,
  maxRedemptions: 10000,
  startsAt: '2024-06-01T00:00:00Z',
  expiresAt: '2024-08-31T23:59:59Z',
  createdAt: '2024-05-15T00:00:00Z',
};

/** Executive-only 20% off, capped at $100 */
export const EXECUTIVE_EXCLUSIVE: PromotionRule = {
  id: 'promo_exec_excl',
  name: 'Executive Member Exclusive',
  type: 'percentage',
  value: 20,
  conditions: {
    allowedMemberTiers: ['executive'],
    minSubtotal: 100,
  },
  stackable: false,
  maxDiscountCap: 100,
  priority: 30,
  currentRedemptions: 0,
  startsAt: '2024-01-01T00:00:00Z',
  createdAt: '2024-01-01T00:00:00Z',
};

/** $25 off orders over $200, stackable */
export const STACKABLE_COUPON: PromotionRule = {
  id: 'promo_25off',
  name: '$25 Off $200+',
  type: 'fixed_amount',
  value: 25,
  conditions: {
    minSubtotal: 200,
  },
  stackable: true,
  priority: 10,
  currentRedemptions: 0,
  startsAt: '2024-01-01T00:00:00Z',
  createdAt: '2024-01-01T00:00:00Z',
};

/** Bulk pricing: $4.99/ea for paper towels when buying 3+ */
export const BULK_PAPER_TOWELS: PromotionRule = {
  id: 'promo_bulk_pt',
  name: 'Bulk Paper Towels',
  type: 'bulk_price',
  value: 4.99,
  conditions: {
    minQuantity: 3,
    includedCategories: ['household'],
  },
  stackable: true,
  priority: 5,
  currentRedemptions: 0,
  startsAt: '2024-01-01T00:00:00Z',
  createdAt: '2024-01-01T00:00:00Z',
};

/** BOGO 50% off on snacks */
export const BOGO_SNACKS: PromotionRule = {
  id: 'promo_bogo_snacks',
  name: 'Buy One Get One 50% Off Snacks',
  type: 'bogo',
  value: 50,
  conditions: {
    includedCategories: ['snacks'],
    minQuantity: 2,
  },
  stackable: true,
  priority: 15,
  currentRedemptions: 0,
  startsAt: '2024-01-01T00:00:00Z',
  createdAt: '2024-01-01T00:00:00Z',
};

/** Expired promotion — should never apply */
export const EXPIRED_PROMO: PromotionRule = {
  id: 'promo_expired',
  name: 'Holiday Special (Expired)',
  type: 'percentage',
  value: 30,
  conditions: {},
  stackable: false,
  priority: 50,
  currentRedemptions: 0,
  startsAt: '2023-11-01T00:00:00Z',
  expiresAt: '2023-12-31T23:59:59Z',
  createdAt: '2023-10-15T00:00:00Z',
};

/** Maxed out redemptions */
export const MAXED_OUT_PROMO: PromotionRule = {
  id: 'promo_maxed',
  name: 'Limited Flash Sale',
  type: 'percentage',
  value: 25,
  conditions: {},
  stackable: false,
  priority: 40,
  currentRedemptions: 500,
  maxRedemptions: 500,
  startsAt: '2024-01-01T00:00:00Z',
  createdAt: '2024-01-01T00:00:00Z',
};

/** Excludes electronics and alcohol */
export const CATEGORY_EXCLUSION_PROMO: PromotionRule = {
  id: 'promo_cat_excl',
  name: 'Everyday Savings (excl. electronics & alcohol)',
  type: 'percentage',
  value: 10,
  conditions: {
    excludedCategories: ['electronics', 'alcohol'],
  },
  stackable: true,
  priority: 5,
  currentRedemptions: 0,
  startsAt: '2024-01-01T00:00:00Z',
  createdAt: '2024-01-01T00:00:00Z',
};

/** Online-only promotion */
export const ONLINE_ONLY_PROMO: PromotionRule = {
  id: 'promo_online',
  name: 'Online-Only $10 Off',
  type: 'fixed_amount',
  value: 10,
  conditions: {
    channel: 'online',
    minSubtotal: 75,
  },
  stackable: true,
  priority: 8,
  currentRedemptions: 0,
  startsAt: '2024-01-01T00:00:00Z',
  createdAt: '2024-01-01T00:00:00Z',
};

/** Requires 90+ days of membership */
export const LOYALTY_PROMO: PromotionRule = {
  id: 'promo_loyalty',
  name: 'Loyal Member Reward',
  type: 'fixed_amount',
  value: 15,
  conditions: {
    minMembershipDays: 90,
    minSubtotal: 100,
  },
  stackable: true,
  priority: 12,
  currentRedemptions: 0,
  startsAt: '2024-01-01T00:00:00Z',
  createdAt: '2024-01-01T00:00:00Z',
};
