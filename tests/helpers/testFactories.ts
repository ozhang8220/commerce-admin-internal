/**
 * Test data factories for the warehouse retail domain.
 *
 * Convention: use createXxx() naming. Pass partial overrides as argument.
 * Each factory returns a valid default object that can be customized.
 */

import {
  Member,
  MemberTier,
  RewardCertificate,
  PromotionRule,
  PromotionEvaluationContext,
  CartLineItem,
  Order,
  SalesChannel,
} from '../../src/types';

let idCounter = 0;
function nextId(prefix: string): string {
  idCounter++;
  return `${prefix}_${idCounter.toString().padStart(6, '0')}`;
}

export function resetIdCounter(): void {
  idCounter = 0;
}

// ─── Members ─────────────────────────────────────────────────────────

export function createMember(overrides?: Partial<Member>): Member {
  return {
    id: nextId('mbr'),
    membershipNumber: `WH-${Math.floor(100000 + Math.random() * 900000)}`,
    tier: 'gold_star',
    status: 'active',
    email: 'member@example.com',
    memberSince: '2022-03-15T00:00:00Z',
    expiresAt: '2025-03-15T00:00:00Z',
    rewardBalance: 0,
    annualSpend: 1250.00,
    marketingOptIn: true,
    ...overrides,
  };
}

export function createExecutiveMember(overrides?: Partial<Member>): Member {
  return createMember({
    tier: 'executive',
    rewardBalance: 45.20,
    annualSpend: 4800.00,
    ...overrides,
  });
}

export function createBusinessMember(overrides?: Partial<Member>): Member {
  return createMember({
    tier: 'business',
    businessName: 'Corner Bakery LLC',
    annualSpend: 12500.00,
    ...overrides,
  });
}

// ─── Cart Items ──────────────────────────────────────────────────────

export function createCartItem(overrides?: Partial<CartLineItem>): CartLineItem {
  return {
    id: nextId('item'),
    sku: `SKU-${Math.floor(10000 + Math.random() * 90000)}`,
    productName: 'Kirkland Signature Paper Towels (12-pack)',
    category: 'household',
    quantity: 1,
    unitPrice: 18.99,
    promoEligible: true,
    ...overrides,
  };
}

// ─── Promotion Rules ─────────────────────────────────────────────────

export function createPromotionRule(overrides?: Partial<PromotionRule>): PromotionRule {
  return {
    id: nextId('promo'),
    name: 'Member Savings Event',
    type: 'percentage',
    value: 10,
    conditions: {},
    stackable: false,
    priority: 10,
    currentRedemptions: 0,
    startsAt: '2024-01-01T00:00:00Z',
    createdAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

// ─── Promotion Context ───────────────────────────────────────────────

export function createPromoContext(
  overrides?: Partial<PromotionEvaluationContext>
): PromotionEvaluationContext {
  return {
    subtotal: 150.00,
    lineItems: [
      createCartItem({ id: 'item_1', unitPrice: 50.00, quantity: 3 }),
    ],
    member: {
      id: 'mbr_1',
      tier: 'gold_star',
      status: 'active',
      memberSinceDays: 365,
    },
    channel: 'warehouse',
    currentTimestamp: '2024-06-15T12:00:00Z',
    ...overrides,
  };
}

// ─── Reward Certificates ─────────────────────────────────────────────

export function createRewardCertificate(
  overrides?: Partial<RewardCertificate>
): RewardCertificate {
  return {
    id: nextId('cert'),
    memberId: 'mbr_1',
    amount: 50.00,
    remainingBalance: 50.00,
    issuedAt: '2024-01-15T00:00:00Z',
    expiresAt: '2025-01-15T00:00:00Z',
    redeemed: false,
    ...overrides,
  };
}

// ─── Orders ──────────────────────────────────────────────────────────

export function createOrder(overrides?: Partial<Order>): Order {
  return {
    id: nextId('ord'),
    orderNumber: `WH-ORD-${Math.floor(10000 + Math.random() * 90000)}`,
    memberId: 'mbr_1',
    memberTier: 'gold_star',
    status: 'pending',
    fulfillmentMethod: 'warehouse_pickup',
    lineItems: [
      {
        id: 'li_1',
        sku: 'SKU-12345',
        productName: 'Kirkland Signature Paper Towels',
        category: 'household',
        quantity: 2,
        unitPrice: 18.99,
        finalPrice: 18.99,
      },
    ],
    subtotal: 37.98,
    totalDiscount: 0,
    promotionsApplied: [],
    rewardCertificateApplied: 0,
    taxAmount: 3.23,
    totalAmount: 41.21,
    createdAt: '2024-06-15T10:00:00Z',
    updatedAt: '2024-06-15T10:00:00Z',
    ...overrides,
  };
}
