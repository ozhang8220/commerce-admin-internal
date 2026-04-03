import {
  DiscountRule,
  DiscountApplication,
  DiscountEvaluationContext,
  DiscountType,
} from '../types';

/**
 * Discount evaluation engine.
 *
 * Takes a set of discount rules and an order context, and determines which
 * discounts apply and how much to deduct. This is one of the more complex
 * pieces of business logic — lots of branching around rule types, conditions,
 * stacking, and edge cases like expired codes or usage limits.
 *
 * Known tech debt:
 * - buy_x_get_y logic is simplified and doesn't handle complex bundle scenarios
 * - Stacking logic doesn't account for order-of-application affecting totals
 */

/**
 * Checks if a discount rule has not expired and has not exceeded its usage limit.
 */
export function isRuleActive(rule: DiscountRule, currentTimestamp: string): boolean {
  const now = new Date(currentTimestamp).getTime();
  const startsAt = new Date(rule.startsAt).getTime();

  if (isNaN(now) || isNaN(startsAt)) {
    return false;
  }

  if (now < startsAt) {
    return false;
  }

  if (rule.expiresAt) {
    const expiresAt = new Date(rule.expiresAt).getTime();
    if (isNaN(expiresAt)) {
      return false;
    }
    if (now > expiresAt) {
      return false;
    }
  }

  if (rule.maxUsageCount !== undefined && rule.currentUsageCount >= rule.maxUsageCount) {
    return false;
  }

  return true;
}

/**
 * Evaluates whether the order context meets the rule's conditions.
 */
export function meetsConditions(
  rule: DiscountRule,
  context: DiscountEvaluationContext
): boolean {
  const { conditions } = rule;

  if (conditions.minSubtotal !== undefined && context.subtotal < conditions.minSubtotal) {
    return false;
  }

  if (conditions.minQuantity !== undefined) {
    const totalQty = context.lineItems.reduce((sum, item) => sum + item.quantity, 0);
    if (totalQty < conditions.minQuantity) {
      return false;
    }
  }

  if (conditions.productIds && conditions.productIds.length > 0) {
    const orderProductIds = new Set(context.lineItems.map((item) => item.productId));
    const hasMatchingProduct = conditions.productIds.some((pid) => orderProductIds.has(pid));
    if (!hasMatchingProduct) {
      return false;
    }
  }

  if (conditions.collectionSlugs && conditions.collectionSlugs.length > 0) {
    const orderSlugs = new Set(context.lineItems.flatMap((item) => item.collectionSlugs));
    const hasMatchingCollection = conditions.collectionSlugs.some((slug) => orderSlugs.has(slug));
    if (!hasMatchingCollection) {
      return false;
    }
  }

  if (conditions.minOrderCount !== undefined && context.customerOrderCount < conditions.minOrderCount) {
    return false;
  }

  if (conditions.customerEmailDomain) {
    const emailDomain = context.customerEmail.split('@')[1];
    if (emailDomain?.toLowerCase() !== conditions.customerEmailDomain.toLowerCase().replace(/^@/, '')) {
      return false;
    }
  }

  return true;
}

/**
 * Calculates the actual discount amount for a given rule and context.
 */
export function calculateDiscountAmount(
  rule: DiscountRule,
  context: DiscountEvaluationContext
): { amount: number; appliedToLineItemIds?: string[] } {
  switch (rule.type) {
    case 'percentage': {
      if (rule.scope === 'order') {
        const amount = context.subtotal * (rule.value / 100);
        return { amount: roundCents(amount) };
      }

      // Line-item scope: apply only to qualifying items
      const qualifyingItems = getQualifyingLineItems(rule, context);
      const itemTotal = qualifyingItems.reduce(
        (sum, item) => sum + item.quantity * item.unitPrice,
        0
      );
      const amount = itemTotal * (rule.value / 100);
      return {
        amount: roundCents(amount),
        appliedToLineItemIds: qualifyingItems.map((item) => item.id),
      };
    }

    case 'fixed_amount': {
      // Fixed amount can't exceed the subtotal
      const amount = Math.min(rule.value, context.subtotal);
      return { amount: roundCents(amount) };
    }

    case 'buy_x_get_y': {
      // Simplified: value represents the free item discount percentage (usually 100)
      // Assumes the cheapest qualifying item is the free one
      const qualifyingItems = getQualifyingLineItems(rule, context);
      if (qualifyingItems.length < 2) {
        return { amount: 0 };
      }

      const sorted = [...qualifyingItems].sort((a, b) => a.unitPrice - b.unitPrice);
      const cheapestItem = sorted[0];
      const amount = cheapestItem.unitPrice * (rule.value / 100);
      return {
        amount: roundCents(amount),
        appliedToLineItemIds: [cheapestItem.id],
      };
    }

    case 'free_shipping': {
      // Free shipping is handled separately in checkout — return 0 here
      // but mark it as applied so the checkout knows to zero out shipping
      return { amount: 0 };
    }

    default: {
      const _exhaustive: never = rule.type;
      console.warn(`Unknown discount type: ${_exhaustive}`);
      return { amount: 0 };
    }
  }
}

/**
 * Main entry point: evaluates all applicable discount rules against an order.
 * Returns an array of discount applications sorted by amount descending.
 */
export function evaluateDiscounts(
  rules: DiscountRule[],
  context: DiscountEvaluationContext
): DiscountApplication[] {
  const applications: DiscountApplication[] = [];
  let hasNonStackableApplied = false;

  // Sort rules: non-stackable first (highest value wins), then stackable
  const sorted = [...rules].sort((a, b) => {
    if (a.stackable === b.stackable) return b.value - a.value;
    return a.stackable ? 1 : -1;
  });

  for (const rule of sorted) {
    if (!isRuleActive(rule, context.currentTimestamp)) {
      continue;
    }

    if (!meetsConditions(rule, context)) {
      continue;
    }

    // Stacking check
    if (!rule.stackable && hasNonStackableApplied) {
      continue;
    }
    if (hasNonStackableApplied && !rule.stackable) {
      continue;
    }

    const { amount, appliedToLineItemIds } = calculateDiscountAmount(rule, context);

    if (amount === 0 && rule.type !== 'free_shipping') {
      continue;
    }

    applications.push({
      ruleId: rule.id,
      code: rule.code,
      discountAmount: amount,
      appliedToLineItemIds,
      reason: buildDiscountReason(rule),
    });

    if (!rule.stackable) {
      hasNonStackableApplied = true;
    }
  }

  return applications.sort((a, b) => b.discountAmount - a.discountAmount);
}

// --- Internal helpers ---

function getQualifyingLineItems(
  rule: DiscountRule,
  context: DiscountEvaluationContext
) {
  const { conditions } = rule;
  return context.lineItems.filter((item) => {
    if (conditions.productIds?.length) {
      return conditions.productIds.includes(item.productId);
    }
    if (conditions.collectionSlugs?.length) {
      return item.collectionSlugs.some((slug) =>
        conditions.collectionSlugs!.includes(slug)
      );
    }
    return true;
  });
}

function roundCents(amount: number): number {
  return Math.round(amount * 100) / 100;
}

function buildDiscountReason(rule: DiscountRule): string {
  const typeLabels: Record<DiscountType, string> = {
    percentage: `${rule.value}% off`,
    fixed_amount: `$${rule.value.toFixed(2)} off`,
    buy_x_get_y: 'Buy X Get Y',
    free_shipping: 'Free shipping',
  };

  return `${typeLabels[rule.type]} (code: ${rule.code})`;
}
