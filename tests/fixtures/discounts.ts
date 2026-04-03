/**
 * Fixed discount rule fixtures for deterministic tests.
 */

import { DiscountRule } from '../../src/types';

export const PERCENTAGE_DISCOUNT: DiscountRule = {
  id: 'disc_fix_001',
  code: 'SUMMER20',
  type: 'percentage',
  scope: 'order',
  value: 20,
  conditions: {
    minSubtotal: 50,
  },
  currentUsageCount: 5,
  maxUsageCount: 100,
  stackable: false,
  startsAt: '2024-06-01T00:00:00Z',
  expiresAt: '2024-09-01T00:00:00Z',
  createdAt: '2024-05-15T00:00:00Z',
};

export const FIXED_AMOUNT_DISCOUNT: DiscountRule = {
  id: 'disc_fix_002',
  code: 'FLAT15',
  type: 'fixed_amount',
  scope: 'order',
  value: 15,
  conditions: {},
  currentUsageCount: 0,
  stackable: true,
  startsAt: '2024-01-01T00:00:00Z',
  createdAt: '2024-01-01T00:00:00Z',
};

export const EXPIRED_DISCOUNT: DiscountRule = {
  id: 'disc_fix_003',
  code: 'OLDCODE',
  type: 'percentage',
  scope: 'order',
  value: 30,
  conditions: {},
  currentUsageCount: 0,
  stackable: false,
  startsAt: '2023-01-01T00:00:00Z',
  expiresAt: '2023-12-31T23:59:59Z',
  createdAt: '2023-01-01T00:00:00Z',
};

export const MAX_USAGE_DISCOUNT: DiscountRule = {
  id: 'disc_fix_004',
  code: 'LIMITED',
  type: 'fixed_amount',
  scope: 'order',
  value: 25,
  conditions: {},
  currentUsageCount: 10,
  maxUsageCount: 10,
  stackable: false,
  startsAt: '2024-01-01T00:00:00Z',
  createdAt: '2024-01-01T00:00:00Z',
};

export const PRODUCT_SPECIFIC_DISCOUNT: DiscountRule = {
  id: 'disc_fix_005',
  code: 'TSHIRT10',
  type: 'percentage',
  scope: 'line_item',
  value: 10,
  conditions: {
    productIds: ['prod_tshirt', 'prod_hoodie'],
  },
  currentUsageCount: 0,
  stackable: true,
  startsAt: '2024-01-01T00:00:00Z',
  createdAt: '2024-01-01T00:00:00Z',
};

export const BUY_X_GET_Y_DISCOUNT: DiscountRule = {
  id: 'disc_fix_006',
  code: 'BOGO',
  type: 'buy_x_get_y',
  scope: 'line_item',
  value: 100,
  conditions: {
    minQuantity: 2,
    collectionSlugs: ['summer-sale'],
  },
  currentUsageCount: 0,
  stackable: false,
  startsAt: '2024-06-01T00:00:00Z',
  createdAt: '2024-05-15T00:00:00Z',
};

export const FREE_SHIPPING_DISCOUNT: DiscountRule = {
  id: 'disc_fix_007',
  code: 'FREESHIP',
  type: 'free_shipping',
  scope: 'shipping',
  value: 0,
  conditions: {
    minSubtotal: 75,
  },
  currentUsageCount: 0,
  stackable: true,
  startsAt: '2024-01-01T00:00:00Z',
  createdAt: '2024-01-01T00:00:00Z',
};
