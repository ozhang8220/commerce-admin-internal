import { describe, it, expect } from 'vitest';
import { isWithinDateWindow, daysBetween, isExpired } from '../../src/utils/dateWindows';

describe('dateWindows', () => {
  describe('isWithinDateWindow', () => {
    it('returns true when current time is within window', () => {
      expect(
        isWithinDateWindow('2024-06-15T12:00:00Z', '2024-01-01T00:00:00Z', '2024-12-31T23:59:59Z')
      ).toBe(true);
    });

    it('returns false when before start', () => {
      expect(
        isWithinDateWindow('2023-12-31T00:00:00Z', '2024-01-01T00:00:00Z', '2024-12-31T23:59:59Z')
      ).toBe(false);
    });

    it('returns false when after expiry', () => {
      expect(
        isWithinDateWindow('2025-01-01T00:00:00Z', '2024-01-01T00:00:00Z', '2024-12-31T23:59:59Z')
      ).toBe(false);
    });

    it('returns true when no expiry is set (open-ended)', () => {
      expect(
        isWithinDateWindow('2030-01-01T00:00:00Z', '2024-01-01T00:00:00Z')
      ).toBe(true);
    });

    it('returns false for invalid date strings', () => {
      expect(isWithinDateWindow('not-a-date', '2024-01-01T00:00:00Z')).toBe(false);
    });
  });

  describe('daysBetween', () => {
    it('calculates days between two dates', () => {
      expect(daysBetween('2024-01-01T00:00:00Z', '2024-01-31T00:00:00Z')).toBe(30);
    });

    it('returns 0 for same date', () => {
      expect(daysBetween('2024-06-15T00:00:00Z', '2024-06-15T00:00:00Z')).toBe(0);
    });

    it('returns 0 for invalid dates', () => {
      expect(daysBetween('invalid', '2024-01-01T00:00:00Z')).toBe(0);
    });
  });

  describe('isExpired', () => {
    it('returns true when past expiry', () => {
      expect(isExpired('2023-01-01T00:00:00Z', '2024-06-15T00:00:00Z')).toBe(true);
    });

    it('returns false when before expiry', () => {
      expect(isExpired('2025-01-01T00:00:00Z', '2024-06-15T00:00:00Z')).toBe(false);
    });

    it('returns true for invalid dates (safe default)', () => {
      expect(isExpired('not-a-date', '2024-06-15T00:00:00Z')).toBe(true);
    });
  });
});
