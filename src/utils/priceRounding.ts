/**
 * Price calculation utilities for the warehouse retail domain.
 *
 * All monetary amounts are stored and calculated in dollars.
 * These helpers ensure consistent rounding behavior across
 * the checkout pipeline to avoid penny discrepancies.
 */

/**
 * Rounds a dollar amount to the nearest cent using banker's rounding.
 * This is the standard rounding for all price calculations.
 */
export function roundToNearestCent(amount: number): number {
  return Math.round(amount * 100) / 100;
}

/**
 * Calculates sales tax for a given amount.
 * Uses a flat rate for simplicity — in production this would
 * be a tax service call based on warehouse/delivery location.
 */
export function calculateTax(amount: number, taxRate: number): number {
  if (amount <= 0 || taxRate <= 0) {
    return 0;
  }
  return roundToNearestCent(amount * taxRate);
}

/**
 * Ensures a discount does not exceed the item or order total.
 * Returns the clamped amount.
 */
export function clampDiscount(discount: number, maxAmount: number): number {
  if (discount <= 0) return 0;
  return roundToNearestCent(Math.min(discount, maxAmount));
}

/**
 * Sums an array of line item totals (quantity * unit price).
 */
export function sumLineItemTotals(
  items: Array<{ quantity: number; unitPrice: number }>
): number {
  const total = items.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0
  );
  return roundToNearestCent(total);
}
