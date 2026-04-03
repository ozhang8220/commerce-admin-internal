/**
 * Simple currency formatting helpers.
 * Not much edge-case complexity here — mostly a thin wrapper around Intl.
 */

const SUPPORTED_CURRENCIES = ['USD', 'CAD', 'EUR', 'GBP', 'AUD', 'JPY'] as const;
export type SupportedCurrency = typeof SUPPORTED_CURRENCIES[number];

export function isSupportedCurrency(code: string): code is SupportedCurrency {
  return SUPPORTED_CURRENCIES.includes(code as SupportedCurrency);
}

export function formatCurrency(amount: number, currencyCode: string): string {
  if (!isSupportedCurrency(currencyCode)) {
    return `${amount.toFixed(2)} ${currencyCode}`;
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currencyCode,
  }).format(amount);
}

/**
 * Converts cents to dollars for display. Most internal amounts are stored
 * in cents to avoid floating-point issues.
 */
export function centsToDollars(cents: number): number {
  return cents / 100;
}
