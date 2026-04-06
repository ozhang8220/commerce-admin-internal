import {
  PromotionRule,
  PromotionApplication,
  PromotionEvaluationContext,
  CartLineItem,
  PromotionType,
  SalesChannel,
} from '../types';
import { isWithinDateWindow } from '../utils/dateWindows';
import { roundToNearestCent, clampDiscount } from '../utils/priceRounding';

/**
 * Promotion evaluation engine for warehouse retail checkout.
 *
 * This is the core pricing logic that determines which promotions apply
 * to a member's cart at checkout. It handles:
 *   - Date window validation (active/inactive promotions)
 *   - Member tier eligibility (Executive-only, Business-only, etc.)
 *   - Sales channel restrictions (warehouse-only, online-only)
 *   - Category inclusions and exclusions
 *   - Quantity and subtotal thresholds
 *   - Stacking vs non-stacking behavior
 *   - Maximum discount caps
 *   - Bulk pricing tiers
 *   - BOGO (buy one get one) logic
 *   - Redemption limit enforcement
 *
 * This module is critical for checkout correctness. Incorrect promotion
 * evaluation can lead to revenue leakage (over-discounting) or member
 * complaints (missed valid discounts). Both are P0 incidents.
 *
 * Known tech debt:
 *   - BOGO logic is simplified (always discounts the cheapest qualifying item)
 *   - Stacking doesn't re-evaluate subtotal thresholds after each application
 *   - Bulk pricing assumes uniform unit price for qualifying items
 */

// ─── Activation & Eligibility ────────────────────────────────────────

/**
 * Checks if a promotion is currently active based on its date window
 * and redemption limits.
 */
export function isPromotionActive(
  rule: PromotionRule,
  currentTimestamp: string
): boolean {
  if (!isWithinDateWindow(currentTimestamp, rule.startsAt, rule.expiresAt)) {
    return false;
  }

  if (
    rule.maxRedemptions !== undefined &&
    rule.currentRedemptions >= rule.maxRedemptions
  ) {
    return false;
  }

  return true;
}

/**
 * Checks whether the member and cart context meet the promotion's
 * eligibility conditions.
 */
export function meetsEligibility(
  rule: PromotionRule,
  context: PromotionEvaluationContext
): boolean {
  const { conditions } = rule;

  // Member must be active
  if (context.member.status !== 'active') {
    return false;
  }

  // Member tier restriction
  if (
    conditions.allowedMemberTiers &&
    conditions.allowedMemberTiers.length > 0
  ) {
    if (!conditions.allowedMemberTiers.includes(context.member.tier)) {
      return false;
    }
  }

  // Sales channel restriction
  if (conditions.channel && conditions.channel !== 'both') {
    if (conditions.channel !== context.channel) {
      return false;
    }
  }

  // Minimum membership tenure
  if (
    conditions.minMembershipDays !== undefined &&
    context.member.memberSinceDays < conditions.minMembershipDays
  ) {
    return false;
  }

  // Minimum subtotal
  if (
    conditions.minSubtotal !== undefined &&
    context.subtotal < conditions.minSubtotal
  ) {
    return false;
  }

  // Minimum quantity across qualifying items
  if (conditions.minQuantity !== undefined) {
    const qualifyingItems = getQualifyingItems(rule, context.lineItems);
    const totalQty = qualifyingItems.reduce(
      (sum, item) => sum + item.quantity,
      0
    );
    if (totalQty < conditions.minQuantity) {
      return false;
    }
  }

  // Check that at least one line item qualifies
  const qualifyingItems = getQualifyingItems(rule, context.lineItems);
  if (qualifyingItems.length === 0) {
    return false;
  }

  return true;
}

// ─── Discount Calculation ────────────────────────────────────────────

/**
 * Calculates the discount amount for a single promotion rule
 * against the given cart context.
 */
export function calculateDiscount(
  rule: PromotionRule,
  context: PromotionEvaluationContext
): { amount: number; appliedToLineItemIds: string[] } {
  const qualifyingItems = getQualifyingItems(rule, context.lineItems);

  if (qualifyingItems.length === 0) {
    return { amount: 0, appliedToLineItemIds: [] };
  }

  let rawAmount: number;
  let appliedToLineItemIds: string[];

  switch (rule.type) {
    case 'percentage': {
      const result = calcPercentageDiscount(rule.value, qualifyingItems);
      rawAmount = result.amount;
      appliedToLineItemIds = result.itemIds;
      break;
    }

    case 'fixed_amount': {
      rawAmount = rule.value;
      appliedToLineItemIds = qualifyingItems.map((item) => item.id);
      break;
    }

    case 'bulk_price': {
      const result = calcBulkPriceDiscount(rule.value, qualifyingItems, rule.conditions.minQuantity);
      rawAmount = result.amount;
      appliedToLineItemIds = result.itemIds;
      break;
    }

    case 'bogo': {
      const result = calcBogoDiscount(rule.value, qualifyingItems);
      rawAmount = result.amount;
      appliedToLineItemIds = result.itemIds;
      break;
    }

    default: {
      const _exhaustive: never = rule.type;
      console.warn(`[promotionEngine] Unknown promotion type: ${_exhaustive}`);
      return { amount: 0, appliedToLineItemIds: [] };
    }
  }

  // Apply max discount cap
  if (rule.maxDiscountCap !== undefined && rule.maxDiscountCap > 0) {
    rawAmount = Math.min(rawAmount, rule.maxDiscountCap);
  }

  // Discount can't exceed qualifying items total
  const qualifyingTotal = qualifyingItems.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0
  );
  const finalAmount = clampDiscount(rawAmount, qualifyingTotal);

  return { amount: finalAmount, appliedToLineItemIds };
}

// ─── Main Entry Point ────────────────────────────────────────────────

/**
 * Evaluates all promotion rules against a cart context and returns
 * the list of applicable discount applications.
 *
 * Rules are evaluated in priority order (highest first). Non-stackable
 * promotions are exclusive — once the best non-stackable promotion is
 * applied, no other non-stackable promotions can apply. Stackable
 * promotions accumulate after the non-stackable winner.
 */
export function evaluatePromotions(
  rules: PromotionRule[],
  context: PromotionEvaluationContext
): PromotionApplication[] {
  const applications: PromotionApplication[] = [];
  let hasNonStackableApplied = false;

  // Sort by priority descending, then by value descending as tiebreaker
  const sorted = [...rules].sort((a, b) => {
    if (a.priority !== b.priority) return b.priority - a.priority;
    return b.value - a.value;
  });

  for (const rule of sorted) {
    if (!isPromotionActive(rule, context.currentTimestamp)) {
      continue;
    }

    if (!meetsEligibility(rule, context)) {
      continue;
    }

    // Stacking enforcement
    if (!rule.stackable && hasNonStackableApplied) {
      continue;
    }

    const { amount, appliedToLineItemIds } = calculateDiscount(rule, context);

    if (amount <= 0) {
      continue;
    }

    applications.push({
      ruleId: rule.id,
      ruleName: rule.name,
      discountAmount: amount,
      appliedToLineItemIds,
      reason: buildPromotionReason(rule, amount),
    });

    if (!rule.stackable) {
      hasNonStackableApplied = true;
    }
  }

  return applications;
}

// ─── Reward Certificate Application ──────────────────────────────────

/**
 * Applies a reward certificate to the remaining balance after
 * promotions have been applied. Reward certificates are issued
 * to Executive members and can be used like store credit.
 *
 * Returns the amount actually applied (which may be less than
 * the certificate balance if the remaining total is smaller).
 */
export function applyRewardCertificate(
  certificateBalance: number,
  subtotalAfterDiscounts: number
): { amountApplied: number; remainingBalance: number } {
  if (certificateBalance <= 0 || subtotalAfterDiscounts <= 0) {
    return { amountApplied: 0, remainingBalance: Math.max(certificateBalance, 0) };
  }

  const amountApplied = roundToNearestCent(
    Math.min(certificateBalance, subtotalAfterDiscounts)
  );

  return {
    amountApplied,
    remainingBalance: roundToNearestCent(certificateBalance - amountApplied),
  };
}

// ─── Internal Helpers ────────────────────────────────────────────────

/**
 * Filters cart line items to only those that qualify for a given
 * promotion rule based on category inclusions/exclusions, SKU
 * restrictions, and promo eligibility flags.
 */
function getQualifyingItems(
  rule: PromotionRule,
  lineItems: CartLineItem[]
): CartLineItem[] {
  const { conditions } = rule;

  return lineItems.filter((item) => {
    // Item must be promo-eligible (some items like gift cards are not)
    if (!item.promoEligible) {
      return false;
    }

    // Category exclusions
    if (conditions.excludedCategories?.length) {
      if (conditions.excludedCategories.includes(item.category)) {
        return false;
      }
    }

    // Category inclusions (if specified, item must be in one of them)
    if (conditions.includedCategories?.length) {
      if (!conditions.includedCategories.includes(item.category)) {
        return false;
      }
    }

    // SKU restrictions
    if (conditions.includedSkus?.length) {
      if (!conditions.includedSkus.includes(item.sku)) {
        return false;
      }
    }

    return true;
  });
}

function calcPercentageDiscount(
  percentage: number,
  items: CartLineItem[]
): { amount: number; itemIds: string[] } {
  const total = items.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0
  );
  return {
    amount: roundToNearestCent(total * (percentage / 100)),
    itemIds: items.map((item) => item.id),
  };
}

function calcBulkPriceDiscount(
  bulkUnitPrice: number,
  items: CartLineItem[],
  minQuantity?: number
): { amount: number; itemIds: string[] } {
  // Bulk pricing: if the member buys >= minQuantity, each qualifying item
  // is priced at bulkUnitPrice instead of the regular price.
  // Savings = (regularPrice - bulkUnitPrice) * quantity for each qualifying item
  const threshold = minQuantity ?? 1;
  const totalQty = items.reduce((sum, item) => sum + item.quantity, 0);

  if (totalQty < threshold) {
    return { amount: 0, itemIds: [] };
  }

  let totalSavings = 0;
  const itemIds: string[] = [];

  for (const item of items) {
    if (item.unitPrice > bulkUnitPrice) {
      totalSavings += (item.unitPrice - bulkUnitPrice) * item.quantity;
      itemIds.push(item.id);
    }
  }

  return {
    amount: roundToNearestCent(totalSavings),
    itemIds,
  };
}

function calcBogoDiscount(
  discountPercentage: number,
  items: CartLineItem[]
): { amount: number; itemIds: string[] } {
  // BOGO: the cheapest qualifying item gets discounted by the given percentage
  // (usually 100% for "buy one get one free", or 50% for "buy one get one half off")
  if (items.length === 0) {
    return { amount: 0, itemIds: [] };
  }

  // Find the cheapest item by unit price
  const sorted = [...items].sort((a, b) => a.unitPrice - b.unitPrice);
  const cheapest = sorted[0];

  // Discount applies to 1 unit of the cheapest item
  const discountAmount = roundToNearestCent(
    cheapest.unitPrice * (discountPercentage / 100)
  );

  return {
    amount: discountAmount,
    itemIds: [cheapest.id],
  };
}

function buildPromotionReason(rule: PromotionRule, amount: number): string {
  const typeLabels: Record<PromotionType, string> = {
    percentage: `${rule.value}% off`,
    fixed_amount: `$${rule.value.toFixed(2)} off`,
    bulk_price: `$${rule.value.toFixed(2)}/ea bulk pricing`,
    bogo: rule.value === 100 ? 'Buy one get one free' : `Buy one get one ${rule.value}% off`,
  };

  const label = typeLabels[rule.type];
  const capNote =
    rule.maxDiscountCap && amount >= rule.maxDiscountCap
      ? ` (capped at $${rule.maxDiscountCap.toFixed(2)})`
      : '';

  return `${rule.name}: ${label}${capNote}`;
}
