/**
 * Promotion types for the warehouse retail pricing engine.
 *
 * Promotions are the core mechanism for member savings, seasonal deals,
 * and bulk purchase incentives. The promotion engine evaluates these
 * rules at checkout to determine applicable discounts.
 */

import { MemberTier } from './member';

export type PromotionType =
  | 'percentage'
  | 'fixed_amount'
  | 'bulk_price'     // e.g., "$4.99 each when you buy 3+"
  | 'bogo';          // Buy one get one (free or discounted)

export type SalesChannel = 'warehouse' | 'online' | 'both';

export interface PromotionConditions {
  /** Minimum order subtotal required to activate */
  minSubtotal?: number;
  /** Minimum total item quantity across qualifying items */
  minQuantity?: number;
  /** Restrict to specific member tiers (empty = all tiers) */
  allowedMemberTiers?: MemberTier[];
  /** Restrict to a specific sales channel */
  channel?: SalesChannel;
  /** Product categories excluded from this promotion */
  excludedCategories?: string[];
  /** Only apply to items in these categories (empty = all categories) */
  includedCategories?: string[];
  /** Only apply to these specific SKUs */
  includedSkus?: string[];
  /** Member must have been active for at least this many days */
  minMembershipDays?: number;
}

export interface PromotionRule {
  id: string;
  name: string;
  type: PromotionType;
  /** Discount value: percentage (0-100), fixed dollar amount, or bulk unit price */
  value: number;
  conditions: PromotionConditions;
  /** Whether this promotion can stack with other promotions */
  stackable: boolean;
  /** Maximum discount amount in dollars (caps the discount) */
  maxDiscountCap?: number;
  /** Priority for evaluation order (higher = evaluated first) */
  priority: number;
  /** Maximum number of times this promotion can be redeemed globally */
  maxRedemptions?: number;
  currentRedemptions: number;
  startsAt: string;
  expiresAt?: string;
  createdAt: string;
}

export interface PromotionApplication {
  ruleId: string;
  ruleName: string;
  discountAmount: number;
  appliedToLineItemIds: string[];
  reason: string;
}

export interface PromotionEvaluationContext {
  /** Cart subtotal before any discounts */
  subtotal: number;
  lineItems: CartLineItem[];
  member: {
    id: string;
    tier: MemberTier;
    status: string;
    memberSinceDays: number;
  };
  channel: SalesChannel;
  /** ISO timestamp of evaluation (for date window checks) */
  currentTimestamp: string;
}

export interface CartLineItem {
  id: string;
  sku: string;
  productName: string;
  category: string;
  quantity: number;
  unitPrice: number;
  /** Whether this item is eligible for promotional pricing at all */
  promoEligible: boolean;
}
