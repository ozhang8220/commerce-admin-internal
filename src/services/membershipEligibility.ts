import { Member, MemberTier, MemberStatus } from '../types';
import { isExpired, daysBetween } from '../utils/dateWindows';

/**
 * Membership eligibility service.
 *
 * Determines whether a member can check out, earn rewards, or access
 * tier-specific benefits. This is a gatekeeper service called early
 * in the checkout flow before promotion evaluation.
 */

export interface EligibilityResult {
  eligible: boolean;
  reason?: string;
  warnings: string[];
}

/**
 * Checks if a member is eligible to make a purchase.
 * Members must be active and have a non-expired membership.
 */
export function canMemberPurchase(
  member: Member,
  currentTimestamp: string
): EligibilityResult {
  const warnings: string[] = [];

  if (member.status === 'suspended') {
    return {
      eligible: false,
      reason: 'Membership is suspended. Please contact member services.',
      warnings,
    };
  }

  if (member.status === 'expired' || isExpired(member.expiresAt, currentTimestamp)) {
    return {
      eligible: false,
      reason: 'Membership has expired. Please renew to continue shopping.',
      warnings,
    };
  }

  if (member.status === 'pending_renewal') {
    // Allow purchase but warn — grace period
    warnings.push('Membership renewal is pending. Please renew soon to avoid interruption.');
  }

  if (member.status !== 'active' && member.status !== 'pending_renewal') {
    return {
      eligible: false,
      reason: `Membership status "${member.status}" is not eligible for purchases.`,
      warnings,
    };
  }

  // Check if membership is expiring within 30 days
  const daysUntilExpiry = daysBetween(currentTimestamp, member.expiresAt);
  if (daysUntilExpiry <= 30 && daysUntilExpiry > 0) {
    warnings.push(`Membership expires in ${daysUntilExpiry} days. Consider renewing.`);
  }

  return { eligible: true, warnings };
}

/**
 * Determines the reward earning rate for a member's tier.
 * Only Executive members earn rewards on purchases.
 */
export function getRewardEarningRate(tier: MemberTier): number {
  switch (tier) {
    case 'executive':
      return 0.02; // 2% back on qualifying purchases
    case 'business':
      return 0;
    case 'gold_star':
      return 0;
    default:
      return 0;
  }
}

/**
 * Calculates the reward amount earned on a purchase.
 * Executive members earn 2% back, capped at $1,000 per transaction.
 */
export function calculateRewardEarnings(
  tier: MemberTier,
  purchaseAmount: number
): number {
  const rate = getRewardEarningRate(tier);
  if (rate === 0 || purchaseAmount <= 0) {
    return 0;
  }

  const MAX_REWARD_PER_TRANSACTION = 1000;
  const earned = purchaseAmount * rate;
  return Math.min(Math.round(earned * 100) / 100, MAX_REWARD_PER_TRANSACTION);
}

/**
 * Checks whether a member qualifies for an Executive tier upgrade
 * based on their annual spend threshold.
 */
export function qualifiesForUpgrade(
  member: Member,
  currentTimestamp: string
): { qualifies: boolean; reason: string } {
  const EXECUTIVE_UPGRADE_THRESHOLD = 3000;

  if (member.tier === 'executive') {
    return { qualifies: false, reason: 'Already an Executive member.' };
  }

  if (member.status !== 'active') {
    return { qualifies: false, reason: 'Membership must be active to upgrade.' };
  }

  if (isExpired(member.expiresAt, currentTimestamp)) {
    return { qualifies: false, reason: 'Membership has expired.' };
  }

  if (member.annualSpend >= EXECUTIVE_UPGRADE_THRESHOLD) {
    return {
      qualifies: true,
      reason: `Annual spend of $${member.annualSpend.toFixed(2)} exceeds $${EXECUTIVE_UPGRADE_THRESHOLD} threshold.`,
    };
  }

  const remaining = EXECUTIVE_UPGRADE_THRESHOLD - member.annualSpend;
  return {
    qualifies: false,
    reason: `$${remaining.toFixed(2)} more in annual spend needed to qualify.`,
  };
}

/**
 * Returns the tier display name for UI rendering.
 */
export function getTierDisplayName(tier: MemberTier): string {
  const names: Record<MemberTier, string> = {
    gold_star: 'Gold Star',
    executive: 'Executive',
    business: 'Business',
  };
  return names[tier] ?? tier;
}
