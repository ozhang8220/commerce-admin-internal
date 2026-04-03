/**
 * Lightweight feature flag evaluation.
 * In production this would talk to LaunchDarkly or similar, but for now
 * we use a static config object that gets loaded at boot. This file is
 * mostly plumbing — not a great test target since behavior is config-driven.
 */

export interface FeatureFlagConfig {
  flags: Record<string, FeatureFlag>;
}

export interface FeatureFlag {
  enabled: boolean;
  /** Percentage of users who should see this (0-100) */
  rolloutPercentage?: number;
  /** Restrict to specific merchant IDs */
  allowedMerchantIds?: string[];
  /** Override for internal/staff users */
  staffOverride?: boolean;
}

export interface FlagEvaluationContext {
  merchantId: string;
  isStaff: boolean;
  /** Stable hash seed for consistent rollout bucketing */
  userId: string;
}

// Simple string hash for rollout bucketing
function simpleHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return Math.abs(hash);
}

let currentConfig: FeatureFlagConfig = { flags: {} };

export function loadFlagConfig(config: FeatureFlagConfig): void {
  currentConfig = config;
}

export function getFlagConfig(): FeatureFlagConfig {
  return currentConfig;
}

/**
 * Evaluates whether a feature flag is enabled for a given context.
 * Returns false for unknown flags.
 */
export function isFeatureEnabled(
  flagName: string,
  context: FlagEvaluationContext
): boolean {
  const flag = currentConfig.flags[flagName];

  if (!flag) {
    return false;
  }

  if (!flag.enabled) {
    return false;
  }

  // Staff override
  if (context.isStaff && flag.staffOverride) {
    return true;
  }

  // Merchant allowlist
  if (flag.allowedMerchantIds && flag.allowedMerchantIds.length > 0) {
    if (!flag.allowedMerchantIds.includes(context.merchantId)) {
      return false;
    }
  }

  // Rollout percentage
  if (flag.rolloutPercentage !== undefined && flag.rolloutPercentage < 100) {
    const bucket = simpleHash(`${flagName}:${context.userId}`) % 100;
    return bucket < flag.rolloutPercentage;
  }

  return true;
}
