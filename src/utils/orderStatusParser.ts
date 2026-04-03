import { OrderStatus, FulfillmentStatus, ShippingEvent, RawExternalStatus } from '../types';

/**
 * Maps raw status strings from external fulfillment providers to our internal
 * OrderStatus type. External providers use inconsistent naming — some send
 * SCREAMING_CASE, some send lowercase with spaces, some use abbreviations.
 *
 * This is one of the more fragile parts of the integration layer and has
 * caused prod incidents when new providers sent unexpected status strings.
 */

const STATUS_ALIASES: Record<string, OrderStatus> = {
  // Common variations of "shipped"
  'shipped': 'shipped',
  'SHIPPED': 'shipped',
  'in_transit': 'shipped',
  'IN_TRANSIT': 'shipped',
  'in transit': 'shipped',
  'out_for_delivery': 'shipped',
  'OUT_FOR_DELIVERY': 'shipped',

  // Delivered
  'delivered': 'delivered',
  'DELIVERED': 'delivered',
  'completed': 'delivered',
  'COMPLETED': 'delivered',

  // Cancelled
  'cancelled': 'cancelled',
  'CANCELLED': 'cancelled',
  'canceled': 'cancelled',
  'CANCELED': 'cancelled',
  'voided': 'cancelled',

  // Processing
  'processing': 'processing',
  'PROCESSING': 'processing',
  'in_progress': 'processing',
  'picked': 'processing',
  'packed': 'processing',
  'PICKED_UP': 'processing',

  // Pending
  'pending': 'pending',
  'PENDING': 'pending',
  'awaiting_payment': 'pending',
  'AWAITING_PAYMENT': 'pending',
  'new': 'pending',

  // Failed
  'failed': 'failed',
  'FAILED': 'failed',
  'payment_failed': 'failed',
  'PAYMENT_FAILED': 'failed',
  'declined': 'failed',

  // On hold
  'on_hold': 'on_hold',
  'ON_HOLD': 'on_hold',
  'held': 'on_hold',
  'fraud_review': 'on_hold',
  'FRAUD_REVIEW': 'on_hold',

  // Refunded
  'refunded': 'refunded',
  'REFUNDED': 'refunded',
  'partially_refunded': 'partially_refunded',
  'PARTIALLY_REFUNDED': 'partially_refunded',
};

/**
 * Normalizes a raw external status string into our internal OrderStatus.
 * Returns 'pending' as fallback for truly unrecognized statuses to avoid
 * breaking downstream displays, but logs a warning.
 */
export function parseExternalStatus(raw: RawExternalStatus): OrderStatus {
  if (!raw || typeof raw !== 'string') {
    return 'pending';
  }

  const trimmed = raw.trim();
  if (trimmed === '') {
    return 'pending';
  }

  // Direct match
  const direct = STATUS_ALIASES[trimmed];
  if (direct) {
    return direct;
  }

  // Try normalized form: lowercase, underscored
  const normalized = trimmed.toLowerCase().replace(/[\s-]+/g, '_');
  const normalizedMatch = STATUS_ALIASES[normalized];
  if (normalizedMatch) {
    return normalizedMatch;
  }

  // Some providers prefix with "order_" or "fulfillment_"
  const stripped = normalized
    .replace(/^order_/, '')
    .replace(/^fulfillment_/, '');
  const strippedMatch = STATUS_ALIASES[stripped];
  if (strippedMatch) {
    return strippedMatch;
  }

  // Unknown status — fallback
  console.warn(`[orderStatusParser] Unrecognized external status: "${raw}"`);
  return 'pending';
}

/**
 * Derives the fulfillment status from an order's line items.
 * This looks at fulfilled quantities vs ordered quantities.
 */
export function deriveFulfillmentStatus(
  lineItems: Array<{ quantity: number; fulfilledQuantity: number; requiresShipping: boolean }>
): FulfillmentStatus {
  const shippable = lineItems.filter((item) => item.requiresShipping);

  if (shippable.length === 0) {
    // Digital-only orders are always "fulfilled"
    return 'fulfilled';
  }

  const totalOrdered = shippable.reduce((sum, item) => sum + item.quantity, 0);
  const totalFulfilled = shippable.reduce((sum, item) => sum + item.fulfilledQuantity, 0);

  if (totalFulfilled === 0) {
    return 'unfulfilled';
  }

  if (totalFulfilled >= totalOrdered) {
    return 'fulfilled';
  }

  return 'partially_fulfilled';
}

/**
 * Determines the latest meaningful shipping event from a list of events.
 * Events may arrive out of order from carriers, so we sort by timestamp.
 * Returns null if there are no events.
 */
export function getLatestShippingEvent(
  events: ShippingEvent[]
): ShippingEvent | null {
  if (!events || events.length === 0) {
    return null;
  }

  const sorted = [...events].sort((a, b) => {
    const dateA = new Date(a.timestamp).getTime();
    const dateB = new Date(b.timestamp).getTime();

    // Handle invalid dates — push them to the end
    if (isNaN(dateA) && isNaN(dateB)) return 0;
    if (isNaN(dateA)) return 1;
    if (isNaN(dateB)) return -1;

    return dateB - dateA;
  });

  return sorted[0];
}

/**
 * Checks whether a status transition is valid according to our state machine.
 * Some transitions are not allowed (e.g., delivered -> pending).
 */
const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled', 'failed', 'on_hold'],
  confirmed: ['processing', 'cancelled', 'on_hold'],
  processing: ['shipped', 'cancelled', 'on_hold'],
  shipped: ['delivered', 'on_hold'],
  delivered: ['refunded', 'partially_refunded'],
  cancelled: ['refunded'],
  refunded: [],
  partially_refunded: ['refunded'],
  on_hold: ['pending', 'confirmed', 'processing', 'cancelled'],
  failed: ['pending', 'cancelled'],
};

export function isValidTransition(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) {
    return false;
  }
  const allowed = VALID_TRANSITIONS[from];
  return allowed ? allowed.includes(to) : false;
}

/**
 * Builds a human-readable summary string for an order's current state.
 * Used in admin dashboards and notification templates.
 */
export function buildOrderStatusSummary(
  status: OrderStatus,
  fulfillmentStatus: FulfillmentStatus,
  lineItemCount: number,
  latestEvent: ShippingEvent | null
): string {
  const parts: string[] = [];

  // Status label
  const statusLabel = status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  parts.push(statusLabel);

  // Item count
  if (lineItemCount === 1) {
    parts.push('(1 item)');
  } else {
    parts.push(`(${lineItemCount} items)`);
  }

  // Fulfillment info
  if (fulfillmentStatus === 'partially_fulfilled') {
    parts.push('— Partially Fulfilled');
  }

  // Latest tracking info
  if (latestEvent?.location) {
    parts.push(`— Last seen: ${latestEvent.location}`);
  }

  return parts.join(' ');
}
