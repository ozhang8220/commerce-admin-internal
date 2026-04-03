export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded'
  | 'partially_refunded'
  | 'on_hold'
  | 'failed';

export type FulfillmentStatus =
  | 'unfulfilled'
  | 'partially_fulfilled'
  | 'fulfilled'
  | 'restocked';

export interface OrderLineItem {
  id: string;
  productId: string;
  variantId: string;
  title: string;
  quantity: number;
  unitPrice: number;
  currency: string;
  fulfilledQuantity: number;
  requiresShipping: boolean;
}

export interface ShippingEvent {
  timestamp: string;
  status: string;
  location?: string;
  carrier?: string;
  trackingNumber?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  fulfillmentStatus: FulfillmentStatus;
  lineItems: OrderLineItem[];
  shippingEvents: ShippingEvent[];
  subtotal: number;
  totalDiscount: number;
  totalTax: number;
  totalAmount: number;
  currency: string;
  customerEmail: string;
  createdAt: string;
  updatedAt: string;
  cancelledAt?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Raw order status string from external fulfillment providers.
 * These come in various formats and need to be normalized.
 */
export type RawExternalStatus = string;

export interface OrderStatusTransition {
  from: OrderStatus;
  to: OrderStatus;
  timestamp: string;
  reason?: string;
}
