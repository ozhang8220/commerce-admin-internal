/**
 * Date/time utilities for checking promotion windows,
 * membership expiry, and reward certificate validity.
 */

/**
 * Checks if a given timestamp falls within a date window [startsAt, expiresAt].
 * If expiresAt is undefined, the window is open-ended.
 * Returns false for invalid date inputs.
 */
export function isWithinDateWindow(
  currentTimestamp: string,
  startsAt: string,
  expiresAt?: string
): boolean {
  const now = new Date(currentTimestamp).getTime();
  const start = new Date(startsAt).getTime();

  if (isNaN(now) || isNaN(start)) {
    return false;
  }

  if (now < start) {
    return false;
  }

  if (expiresAt) {
    const end = new Date(expiresAt).getTime();
    if (isNaN(end)) {
      return false;
    }
    if (now > end) {
      return false;
    }
  }

  return true;
}

/**
 * Calculates the number of whole days between two ISO timestamps.
 * Used for membership tenure checks.
 */
export function daysBetween(startDate: string, endDate: string): number {
  const start = new Date(startDate).getTime();
  const end = new Date(endDate).getTime();

  if (isNaN(start) || isNaN(end)) {
    return 0;
  }

  const diffMs = Math.abs(end - start);
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Checks whether a membership expiration date has passed.
 */
export function isExpired(expiresAt: string, currentTimestamp: string): boolean {
  const expiry = new Date(expiresAt).getTime();
  const now = new Date(currentTimestamp).getTime();

  if (isNaN(expiry) || isNaN(now)) {
    return true; // treat invalid dates as expired for safety
  }

  return now > expiry;
}
