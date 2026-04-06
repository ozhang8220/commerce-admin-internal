/**
 * Order and cart types for the warehouse retail domain.
 */

import { PromotionApplication } from './promotion';
import { MemberTier } from './member';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'ready_for_pickup'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export type FulfillmentMethod = 'warehouse_pickup' | 'home_delivery' | 'business_delivery';

export interface OrderLineItem {
  id: string;
  sku: string;
  productName: string;
  category: string;
  quantity: number;
  unitPrice: number;
  /** Price after promotions applied */
  finalPrice: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  memberId: string;
  memberTier: MemberTier;
  status: OrderStatus;
  fulfillmentMethod: FulfillmentMethod;
  lineItems: OrderLineItem[];
  subtotal: number;
  totalDiscount: number;
  promotionsApplied: PromotionApplication[];
  rewardCertificateApplied: number;
  taxAmount: number;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
  cancelledAt?: string;
}

export interface OrderStatusTransition {
  from: OrderStatus;
  to: OrderStatus;
  timestamp: string;
  reason?: string;
}
