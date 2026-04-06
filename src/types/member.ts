/**
 * Member and membership types for the warehouse retail domain.
 *
 * Members have tiers that affect pricing, promotion eligibility,
 * and reward earning rates. These map to the membership levels
 * offered by the warehouse club.
 */

export type MemberTier = 'gold_star' | 'executive' | 'business';

export type MemberStatus = 'active' | 'expired' | 'suspended' | 'pending_renewal';

export interface Member {
  id: string;
  membershipNumber: string;
  tier: MemberTier;
  status: MemberStatus;
  email: string;
  businessName?: string;
  /** ISO timestamp when membership was first created */
  memberSince: string;
  /** ISO timestamp of current membership period expiry */
  expiresAt: string;
  /** Accumulated reward balance in dollars (Executive members only) */
  rewardBalance: number;
  /** Total spend in current membership year */
  annualSpend: number;
  /** Whether this member has opted into marketing communications */
  marketingOptIn: boolean;
}

/**
 * Reward certificate issued to Executive members annually.
 * Can be applied at checkout toward qualifying purchases.
 */
export interface RewardCertificate {
  id: string;
  memberId: string;
  amount: number;
  remainingBalance: number;
  issuedAt: string;
  expiresAt: string;
  redeemed: boolean;
}
