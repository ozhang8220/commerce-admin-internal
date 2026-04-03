export type DiscountType = 'percentage' | 'fixed_amount' | 'buy_x_get_y' | 'free_shipping';

export type DiscountScope = 'order' | 'line_item' | 'shipping';

export interface DiscountCondition {
  /** Minimum order subtotal required */
  minSubtotal?: number;
  /** Minimum quantity of qualifying items */
  minQuantity?: number;
  /** Only apply to these product IDs */
  productIds?: string[];
  /** Only apply to these collection/category slugs */
  collectionSlugs?: string[];
  /** Customer must have placed at least this many previous orders */
  minOrderCount?: number;
  /** Customer email domain restriction (e.g., "@company.com") */
  customerEmailDomain?: string;
}

export interface DiscountRule {
  id: string;
  code: string;
  type: DiscountType;
  scope: DiscountScope;
  value: number;
  conditions: DiscountCondition;
  maxUsageCount?: number;
  currentUsageCount: number;
  stackable: boolean;
  startsAt: string;
  expiresAt?: string;
  createdAt: string;
}

export interface DiscountApplication {
  ruleId: string;
  code: string;
  discountAmount: number;
  appliedToLineItemIds?: string[];
  reason: string;
}

export interface DiscountEvaluationContext {
  subtotal: number;
  lineItems: Array<{
    id: string;
    productId: string;
    collectionSlugs: string[];
    quantity: number;
    unitPrice: number;
  }>;
  customerEmail: string;
  customerOrderCount: number;
  currentTimestamp: string;
}
