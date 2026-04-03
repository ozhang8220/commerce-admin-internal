/**
 * Generic retry-with-exponential-backoff utility.
 * Used across services that call external APIs (notification delivery,
 * payment processing, inventory sync, etc.)
 *
 * Supports configurable max retries, base delay, jitter, and an optional
 * predicate to decide whether a given error is retryable.
 */

export interface RetryOptions {
  maxRetries: number;
  baseDelayMs: number;
  maxDelayMs?: number;
  /** Multiplier for exponential growth. Defaults to 2. */
  backoffFactor?: number;
  /** Add random jitter to prevent thundering herd. Defaults to true. */
  jitter?: boolean;
  /** Predicate to decide if the error warrants a retry. Defaults to always true. */
  isRetryable?: (error: unknown) => boolean;
  /** Called before each retry with attempt number and error */
  onRetry?: (attempt: number, error: unknown, delayMs: number) => void;
}

export interface RetryResult<T> {
  data: T;
  attempts: number;
}

const DEFAULT_MAX_DELAY_MS = 30_000;
const DEFAULT_BACKOFF_FACTOR = 2;

/**
 * Calculates the delay for a given attempt using exponential backoff.
 * Exported for testing.
 */
export function calculateDelay(
  attempt: number,
  baseDelayMs: number,
  backoffFactor: number,
  maxDelayMs: number,
  jitter: boolean
): number {
  const exponentialDelay = baseDelayMs * Math.pow(backoffFactor, attempt);
  const capped = Math.min(exponentialDelay, maxDelayMs);

  if (jitter) {
    // Full jitter: random value between 0 and capped delay
    return Math.floor(Math.random() * capped);
  }

  return capped;
}

/**
 * Executes an async function with exponential backoff retry logic.
 *
 * @example
 * const result = await retryWithBackoff(
 *   () => sendEmail(payload),
 *   { maxRetries: 3, baseDelayMs: 500 }
 * );
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions
): Promise<RetryResult<T>> {
  const {
    maxRetries,
    baseDelayMs,
    maxDelayMs = DEFAULT_MAX_DELAY_MS,
    backoffFactor = DEFAULT_BACKOFF_FACTOR,
    jitter = true,
    isRetryable = () => true,
    onRetry,
  } = options;

  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const data = await fn();
      return { data, attempts: attempt + 1 };
    } catch (error) {
      lastError = error;

      if (attempt >= maxRetries) {
        break;
      }

      if (!isRetryable(error)) {
        break;
      }

      const delay = calculateDelay(attempt, baseDelayMs, backoffFactor, maxDelayMs, jitter);

      if (onRetry) {
        onRetry(attempt + 1, error, delay);
      }

      await sleep(delay);
    }
  }

  throw lastError;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
