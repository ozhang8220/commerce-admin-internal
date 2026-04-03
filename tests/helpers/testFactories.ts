/**
 * Test data factories for creating realistic test objects.
 * Each factory returns a valid default object that can be overridden.
 *
 * Convention: use createXxx() naming. Pass partial overrides as argument.
 */

import {
  Order,
  OrderLineItem,
  DiscountRule,
  DiscountEvaluationContext,
  NotificationPayload,
  NotificationPreference,
  ShippingEvent,
} from '../../src/types';

let idCounter = 0;
function nextId(prefix: string): string {
  idCounter++;
  return `${prefix}_${idCounter.toString().padStart(6, '0')}`;
}

// Reset counter between test runs
export function resetIdCounter(): void {
  idCounter = 0;
}

export function createOrder(overrides?: Partial<Order>): Order {
  return {
    id: nextId('ord'),
    orderNumber: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
    status: 'pending',
    fulfillmentStatus: 'unfulfilled',
    lineItems: [createLineItem()],
    shippingEvents: [],
    subtotal: 49.99,
    totalDiscount: 0,
    totalTax: 4.50,
    totalAmount: 54.49,
    currency: 'USD',
    customerEmail: 'customer@example.com',
    createdAt: '2024-01-15T10:30:00Z',
    updatedAt: '2024-01-15T10:30:00Z',
    ...overrides,
  };
}

export function createLineItem(overrides?: Partial<OrderLineItem>): OrderLineItem {
  return {
    id: nextId('li'),
    productId: nextId('prod'),
    variantId: nextId('var'),
    title: 'Classic T-Shirt',
    quantity: 1,
    unitPrice: 29.99,
    currency: 'USD',
    fulfilledQuantity: 0,
    requiresShipping: true,
    ...overrides,
  };
}

export function createShippingEvent(overrides?: Partial<ShippingEvent>): ShippingEvent {
  return {
    timestamp: '2024-01-16T14:00:00Z',
    status: 'in_transit',
    location: 'Distribution Center, TX',
    carrier: 'UPS',
    trackingNumber: '1Z999AA10123456784',
    ...overrides,
  };
}

export function createDiscountRule(overrides?: Partial<DiscountRule>): DiscountRule {
  return {
    id: nextId('disc'),
    code: 'SAVE10',
    type: 'percentage',
    scope: 'order',
    value: 10,
    conditions: {},
    currentUsageCount: 0,
    stackable: false,
    startsAt: '2024-01-01T00:00:00Z',
    createdAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

export function createDiscountContext(
  overrides?: Partial<DiscountEvaluationContext>
): DiscountEvaluationContext {
  return {
    subtotal: 100,
    lineItems: [
      {
        id: 'li_1',
        productId: 'prod_1',
        collectionSlugs: ['summer-sale'],
        quantity: 2,
        unitPrice: 50,
      },
    ],
    customerEmail: 'customer@example.com',
    customerOrderCount: 3,
    currentTimestamp: '2024-06-15T12:00:00Z',
    ...overrides,
  };
}

export function createNotificationPayload(
  overrides?: Partial<NotificationPayload>
): NotificationPayload {
  return {
    recipientId: nextId('user'),
    recipientEmail: 'merchant@shopdirect.com',
    recipientPhone: '+1-555-0100',
    category: 'order_update',
    channel: 'email',
    subject: 'Order #1234 has shipped',
    body: 'Your order is on its way!',
    priority: 'normal',
    ...overrides,
  };
}

export function createNotificationPreference(
  overrides?: Partial<NotificationPreference>
): NotificationPreference {
  return {
    category: 'order_update',
    channels: ['email', 'in_app'],
    enabled: true,
    ...overrides,
  };
}
