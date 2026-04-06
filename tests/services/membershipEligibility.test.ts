import { describe, it, expect } from 'vitest';
import {
  canMemberPurchase,
  getRewardEarningRate,
  calculateRewardEarnings,
  qualifiesForUpgrade,
  getTierDisplayName,
} from '../../src/services/membershipEligibility';
import { createMember, createExecutiveMember, createBusinessMember } from '../helpers/testFactories';
import {
  ACTIVE_GOLD_STAR,
  ACTIVE_EXECUTIVE,
  EXPIRED_MEMBER,
  SUSPENDED_MEMBER,
  PENDING_RENEWAL_MEMBER,
} from '../fixtures/members';

/**
 * Membership eligibility tests.
 *
 * This is a well-tested module that serves as a style reference
 * for how tests should be structured in this repo.
 */

const NOW = '2024-06-15T12:00:00Z';

describe('membershipEligibility', () => {
  describe('canMemberPurchase', () => {
    it('allows active members to purchase', () => {
      const result = canMemberPurchase(ACTIVE_GOLD_STAR, NOW);
      expect(result.eligible).toBe(true);
      expect(result.reason).toBeUndefined();
    });

    it('allows active executive members to purchase', () => {
      const result = canMemberPurchase(ACTIVE_EXECUTIVE, NOW);
      expect(result.eligible).toBe(true);
    });

    it('blocks suspended members', () => {
      const result = canMemberPurchase(SUSPENDED_MEMBER, NOW);
      expect(result.eligible).toBe(false);
      expect(result.reason).toContain('suspended');
    });

    it('blocks expired members', () => {
      const result = canMemberPurchase(EXPIRED_MEMBER, NOW);
      expect(result.eligible).toBe(false);
      expect(result.reason).toContain('expired');
    });

    it('blocks members whose expiresAt has passed even if status is active', () => {
      const member = createMember({
        status: 'active',
        expiresAt: '2023-01-01T00:00:00Z',
      });
      const result = canMemberPurchase(member, NOW);
      expect(result.eligible).toBe(false);
      expect(result.reason).toContain('expired');
    });

    it('allows pending_renewal members with a warning', () => {
      const result = canMemberPurchase(PENDING_RENEWAL_MEMBER, NOW);
      expect(result.eligible).toBe(true);
      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings[0]).toContain('renewal');
    });

    it('warns when membership expires within 30 days', () => {
      const member = createMember({
        expiresAt: '2024-07-10T00:00:00Z', // ~25 days from NOW
      });
      const result = canMemberPurchase(member, NOW);
      expect(result.eligible).toBe(true);
      expect(result.warnings.some((w) => w.includes('expires in'))).toBe(true);
    });

    it('does not warn when membership has more than 30 days left', () => {
      const member = createMember({
        expiresAt: '2025-06-15T00:00:00Z',
      });
      const result = canMemberPurchase(member, NOW);
      expect(result.eligible).toBe(true);
      expect(result.warnings).toHaveLength(0);
    });
  });

  describe('getRewardEarningRate', () => {
    it('returns 2% for executive members', () => {
      expect(getRewardEarningRate('executive')).toBe(0.02);
    });

    it('returns 0 for gold_star members', () => {
      expect(getRewardEarningRate('gold_star')).toBe(0);
    });

    it('returns 0 for business members', () => {
      expect(getRewardEarningRate('business')).toBe(0);
    });
  });

  describe('calculateRewardEarnings', () => {
    it('calculates 2% for executive members', () => {
      expect(calculateRewardEarnings('executive', 500)).toBe(10.00);
    });

    it('returns 0 for non-executive members', () => {
      expect(calculateRewardEarnings('gold_star', 500)).toBe(0);
      expect(calculateRewardEarnings('business', 500)).toBe(0);
    });

    it('caps at $1,000 per transaction', () => {
      // 2% of $60,000 = $1,200, but capped at $1,000
      expect(calculateRewardEarnings('executive', 60000)).toBe(1000);
    });

    it('returns 0 for zero or negative purchase amounts', () => {
      expect(calculateRewardEarnings('executive', 0)).toBe(0);
      expect(calculateRewardEarnings('executive', -100)).toBe(0);
    });

    it('rounds to nearest cent', () => {
      // 2% of $33.33 = $0.6666 → $0.67
      expect(calculateRewardEarnings('executive', 33.33)).toBe(0.67);
    });
  });

  describe('qualifiesForUpgrade', () => {
    it('returns true for gold_star member over $3,000 annual spend', () => {
      const member = createMember({ annualSpend: 3500 });
      const result = qualifiesForUpgrade(member, NOW);
      expect(result.qualifies).toBe(true);
      expect(result.reason).toContain('exceeds');
    });

    it('returns false for member under threshold', () => {
      const member = createMember({ annualSpend: 1500 });
      const result = qualifiesForUpgrade(member, NOW);
      expect(result.qualifies).toBe(false);
      expect(result.reason).toContain('more in annual spend');
    });

    it('returns false for already-executive members', () => {
      const member = createExecutiveMember();
      const result = qualifiesForUpgrade(member, NOW);
      expect(result.qualifies).toBe(false);
      expect(result.reason).toContain('Already');
    });

    it('returns false for inactive members', () => {
      const member = createMember({ status: 'suspended', annualSpend: 5000 });
      const result = qualifiesForUpgrade(member, NOW);
      expect(result.qualifies).toBe(false);
    });

    it('returns false for expired members', () => {
      const member = createMember({
        annualSpend: 5000,
        expiresAt: '2023-01-01T00:00:00Z',
      });
      const result = qualifiesForUpgrade(member, NOW);
      expect(result.qualifies).toBe(false);
    });

    it('qualifies at exactly $3,000 threshold', () => {
      const member = createMember({ annualSpend: 3000 });
      const result = qualifiesForUpgrade(member, NOW);
      expect(result.qualifies).toBe(true);
    });
  });

  describe('getTierDisplayName', () => {
    it('returns correct display names', () => {
      expect(getTierDisplayName('gold_star')).toBe('Gold Star');
      expect(getTierDisplayName('executive')).toBe('Executive');
      expect(getTierDisplayName('business')).toBe('Business');
    });
  });
});
