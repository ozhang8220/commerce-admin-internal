import { describe, it, expect } from 'vitest';
import {
  roundToNearestCent,
  calculateTax,
  clampDiscount,
  sumLineItemTotals,
} from '../../src/utils/priceRounding';

describe('priceRounding', () => {
  describe('roundToNearestCent', () => {
    it('rounds to two decimal places', () => {
      expect(roundToNearestCent(10.456)).toBe(10.46);
      expect(roundToNearestCent(10.454)).toBe(10.45);
    });

    it('handles clean values', () => {
      expect(roundToNearestCent(10.00)).toBe(10.00);
      expect(roundToNearestCent(0)).toBe(0);
    });
  });

  describe('calculateTax', () => {
    it('calculates tax correctly', () => {
      expect(calculateTax(100, 0.085)).toBe(8.50);
    });

    it('returns 0 for zero or negative amounts', () => {
      expect(calculateTax(0, 0.085)).toBe(0);
      expect(calculateTax(-10, 0.085)).toBe(0);
    });

    it('returns 0 for zero tax rate', () => {
      expect(calculateTax(100, 0)).toBe(0);
    });
  });

  describe('clampDiscount', () => {
    it('returns discount when under max', () => {
      expect(clampDiscount(10, 50)).toBe(10);
    });

    it('clamps to max when discount exceeds it', () => {
      expect(clampDiscount(100, 50)).toBe(50);
    });

    it('returns 0 for negative discounts', () => {
      expect(clampDiscount(-5, 50)).toBe(0);
    });
  });

  describe('sumLineItemTotals', () => {
    it('sums quantity * unitPrice for all items', () => {
      const items = [
        { quantity: 2, unitPrice: 10.00 },
        { quantity: 1, unitPrice: 5.50 },
      ];
      expect(sumLineItemTotals(items)).toBe(25.50);
    });

    it('returns 0 for empty array', () => {
      expect(sumLineItemTotals([])).toBe(0);
    });
  });
});
