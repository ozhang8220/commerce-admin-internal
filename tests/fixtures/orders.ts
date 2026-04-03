/**
 * Fixed order fixtures for deterministic tests.
 * Use factories (testFactories.ts) when you need dynamic data;
 * use these fixtures when you need stable, known values.
 */

import { Order, ShippingEvent } from '../../src/types';

export const SAMPLE_PENDING_ORDER: Order = {
  id: 'ord_fixture_001',
  orderNumber: 'ORD-4521',
  status: 'pending',
  fulfillmentStatus: 'unfulfilled',
  lineItems: [
    {
      id: 'li_fix_001',
      productId: 'prod_tshirt',
      variantId: 'var_tshirt_m',
      title: 'Classic T-Shirt (M)',
      quantity: 2,
      unitPrice: 29.99,
      currency: 'USD',
      fulfilledQuantity: 0,
      requiresShipping: true,
    },
    {
      id: 'li_fix_002',
      productId: 'prod_mug',
      variantId: 'var_mug_white',
      title: 'Logo Mug',
      quantity: 1,
      unitPrice: 14.99,
      currency: 'USD',
      fulfilledQuantity: 0,
      requiresShipping: true,
    },
  ],
  shippingEvents: [],
  subtotal: 74.97,
  totalDiscount: 0,
  totalTax: 6.37,
  totalAmount: 81.34,
  currency: 'USD',
  customerEmail: 'jane.doe@example.com',
  createdAt: '2024-03-10T09:15:00Z',
  updatedAt: '2024-03-10T09:15:00Z',
};

export const SAMPLE_SHIPPED_ORDER: Order = {
  ...SAMPLE_PENDING_ORDER,
  id: 'ord_fixture_002',
  orderNumber: 'ORD-4522',
  status: 'shipped',
  fulfillmentStatus: 'fulfilled',
  lineItems: SAMPLE_PENDING_ORDER.lineItems.map((item) => ({
    ...item,
    fulfilledQuantity: item.quantity,
  })),
  shippingEvents: [
    {
      timestamp: '2024-03-11T14:00:00Z',
      status: 'picked_up',
      location: 'Warehouse, CA',
      carrier: 'FedEx',
      trackingNumber: 'FEDEX123456789',
    },
    {
      timestamp: '2024-03-12T08:30:00Z',
      status: 'in_transit',
      location: 'Sort Facility, NV',
      carrier: 'FedEx',
      trackingNumber: 'FEDEX123456789',
    },
  ],
  updatedAt: '2024-03-12T08:30:00Z',
};

export const SAMPLE_CANCELLED_ORDER: Order = {
  ...SAMPLE_PENDING_ORDER,
  id: 'ord_fixture_003',
  orderNumber: 'ORD-4523',
  status: 'cancelled',
  cancelledAt: '2024-03-10T11:00:00Z',
  updatedAt: '2024-03-10T11:00:00Z',
};

export const SHIPPING_EVENTS_OUT_OF_ORDER: ShippingEvent[] = [
  {
    timestamp: '2024-03-12T08:30:00Z',
    status: 'in_transit',
    location: 'Sort Facility, NV',
    carrier: 'FedEx',
  },
  {
    timestamp: '2024-03-13T16:45:00Z',
    status: 'delivered',
    location: 'Customer Address, OR',
    carrier: 'FedEx',
  },
  {
    timestamp: '2024-03-11T14:00:00Z',
    status: 'picked_up',
    location: 'Warehouse, CA',
    carrier: 'FedEx',
  },
];
