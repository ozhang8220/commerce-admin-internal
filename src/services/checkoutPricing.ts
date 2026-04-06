import {
  PromotionRule,
  PromotionApplication,
  PromotionEvaluationContext,
  CartLineItem,
  Member,
  RewardCertificate,
  SalesChannel,
} from '../types';
import { evaluatePromotions, applyRewardCertificate } from './promotionEngine';
import { canMemberPurchase, calculateRewardEarnings } from './membershipEligibility';
import { roundToNearestCent, calculateTax, sumLineItemTotals } from '../utils/priceRounding';

/**
 * Checkout pricing orchestrator.
 *
 * Coordinates the full pricing pipeline: membership validation,
 * promotion evaluation, reward certificate application, tax
 * calculation, and final total computation.
 *
 * This is the top-level service that the checkout API calls.
 */

export interface CheckoutRequest {
  member: Member;
  lineItems: CartLineItem[];
  channel: SalesChannel;
  promotionRules: PromotionRule[];
  rewardCertificate?: RewardCertificate;
  taxRate: number;
  currentTimestamp: string;
}

export interface CheckoutPricingResult {
  eligible: boolean;
  eligibilityReason?: string;
  warnings: string[];
  subtotal: number;
  promotionsApplied: PromotionApplication[];
  totalDiscount: number;
  rewardCertificateApplied: number;
  taxAmount: number;
  totalAmount: number;
  rewardEarned: number;
}

/**
 * Computes the full pricing breakdown for a checkout.
 */
export function computeCheckoutPricing(
  request: CheckoutRequest
): CheckoutPricingResult {
  const {
    member,
    lineItems,
    channel,
    promotionRules,
    rewardCertificate,
    taxRate,
    currentTimestamp,
  } = request;

  // Step 1: Verify membership eligibility
  const eligibility = canMemberPurchase(member, currentTimestamp);
  if (!eligibility.eligible) {
    return {
      eligible: false,
      eligibilityReason: eligibility.reason,
      warnings: eligibility.warnings,
      subtotal: 0,
      promotionsApplied: [],
      totalDiscount: 0,
      rewardCertificateApplied: 0,
      taxAmount: 0,
      totalAmount: 0,
      rewardEarned: 0,
    };
  }

  // Step 2: Calculate subtotal
  const subtotal = sumLineItemTotals(lineItems);

  // Step 3: Build promotion evaluation context
  const daysSinceMembership = Math.floor(
    (new Date(currentTimestamp).getTime() - new Date(member.memberSince).getTime()) /
      (1000 * 60 * 60 * 24)
  );

  const promoContext: PromotionEvaluationContext = {
    subtotal,
    lineItems,
    member: {
      id: member.id,
      tier: member.tier,
      status: member.status,
      memberSinceDays: Math.max(daysSinceMembership, 0),
    },
    channel,
    currentTimestamp,
  };

  // Step 4: Evaluate promotions
  const promotionsApplied = evaluatePromotions(promotionRules, promoContext);
  const totalDiscount = roundToNearestCent(
    promotionsApplied.reduce((sum, p) => sum + p.discountAmount, 0)
  );

  // Step 5: Apply reward certificate (if provided)
  let rewardCertificateApplied = 0;
  const subtotalAfterDiscounts = roundToNearestCent(subtotal - totalDiscount);

  if (rewardCertificate && !rewardCertificate.redeemed) {
    const certResult = applyRewardCertificate(
      rewardCertificate.remainingBalance,
      subtotalAfterDiscounts
    );
    rewardCertificateApplied = certResult.amountApplied;
  }

  // Step 6: Calculate tax on the post-discount amount
  const taxableAmount = roundToNearestCent(
    subtotalAfterDiscounts - rewardCertificateApplied
  );
  const taxAmount = calculateTax(Math.max(taxableAmount, 0), taxRate);

  // Step 7: Compute final total
  const totalAmount = roundToNearestCent(
    Math.max(taxableAmount, 0) + taxAmount
  );

  // Step 8: Calculate reward earnings (Executive members only)
  const rewardEarned = calculateRewardEarnings(member.tier, totalAmount);

  return {
    eligible: true,
    warnings: eligibility.warnings,
    subtotal,
    promotionsApplied,
    totalDiscount,
    rewardCertificateApplied,
    taxAmount,
    totalAmount,
    rewardEarned,
  };
}
