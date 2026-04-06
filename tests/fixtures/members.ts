/**
 * Fixed member fixtures for deterministic tests.
 */

import { Member, RewardCertificate } from '../../src/types';

export const ACTIVE_GOLD_STAR: Member = {
  id: 'mbr_gold_001',
  membershipNumber: 'WH-100001',
  tier: 'gold_star',
  status: 'active',
  email: 'jane.smith@example.com',
  memberSince: '2022-01-10T00:00:00Z',
  expiresAt: '2025-01-10T00:00:00Z',
  rewardBalance: 0,
  annualSpend: 1850.00,
  marketingOptIn: true,
};

export const ACTIVE_EXECUTIVE: Member = {
  id: 'mbr_exec_001',
  membershipNumber: 'WH-200001',
  tier: 'executive',
  status: 'active',
  email: 'john.doe@example.com',
  memberSince: '2020-06-01T00:00:00Z',
  expiresAt: '2025-06-01T00:00:00Z',
  rewardBalance: 72.50,
  annualSpend: 5200.00,
  marketingOptIn: true,
};

export const ACTIVE_BUSINESS: Member = {
  id: 'mbr_biz_001',
  membershipNumber: 'WH-300001',
  tier: 'business',
  status: 'active',
  email: 'purchasing@cornerbakery.com',
  businessName: 'Corner Bakery LLC',
  memberSince: '2021-09-15T00:00:00Z',
  expiresAt: '2025-09-15T00:00:00Z',
  rewardBalance: 0,
  annualSpend: 14200.00,
  marketingOptIn: false,
};

export const EXPIRED_MEMBER: Member = {
  id: 'mbr_exp_001',
  membershipNumber: 'WH-400001',
  tier: 'gold_star',
  status: 'expired',
  email: 'expired@example.com',
  memberSince: '2019-01-01T00:00:00Z',
  expiresAt: '2023-01-01T00:00:00Z',
  rewardBalance: 0,
  annualSpend: 0,
  marketingOptIn: false,
};

export const SUSPENDED_MEMBER: Member = {
  id: 'mbr_sus_001',
  membershipNumber: 'WH-500001',
  tier: 'gold_star',
  status: 'suspended',
  email: 'suspended@example.com',
  memberSince: '2021-03-01T00:00:00Z',
  expiresAt: '2025-03-01T00:00:00Z',
  rewardBalance: 0,
  annualSpend: 500.00,
  marketingOptIn: false,
};

export const PENDING_RENEWAL_MEMBER: Member = {
  id: 'mbr_pend_001',
  membershipNumber: 'WH-600001',
  tier: 'executive',
  status: 'pending_renewal',
  email: 'pending@example.com',
  memberSince: '2020-04-01T00:00:00Z',
  expiresAt: '2024-12-01T00:00:00Z',
  rewardBalance: 30.00,
  annualSpend: 3500.00,
  marketingOptIn: true,
};

export const EXECUTIVE_REWARD_CERTIFICATE: RewardCertificate = {
  id: 'cert_001',
  memberId: 'mbr_exec_001',
  amount: 72.50,
  remainingBalance: 72.50,
  issuedAt: '2024-01-15T00:00:00Z',
  expiresAt: '2025-01-15T00:00:00Z',
  redeemed: false,
};
