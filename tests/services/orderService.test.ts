import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OrderService, OrderRepository, AuditLogger } from '../../src/services/orderService';
import { createOrder } from '../helpers/testFactories';
import { SAMPLE_PENDING_ORDER, SAMPLE_SHIPPED_ORDER } from '../fixtures/orders';

/**
 * OrderService tests.
 *
 * These tests exist but are fairly shallow — they cover the basic happy path
 * but miss important error handling, edge cases, and some methods entirely.
 * Good candidate for improving existing test quality.
 */

function createMockRepository(): OrderRepository & {
  _orders: Map<string, ReturnType<typeof createOrder>>;
} {
  const orders = new Map<string, ReturnType<typeof createOrder>>();

  return {
    _orders: orders,

    async findById(id: string) {
      return orders.get(id) || null;
    },

    async save(order) {
      orders.set(order.id, order);
      return order;
    },

    async findByCustomerEmail(email: string) {
      return Array.from(orders.values()).filter(
        (o) => o.customerEmail === email
      );
    },
  };
}

function createMockAuditLogger(): AuditLogger {
  return {
    logTransition: vi.fn().mockResolvedValue(undefined),
  };
}

describe('OrderService', () => {
  let repository: ReturnType<typeof createMockRepository>;
  let auditLogger: ReturnType<typeof createMockAuditLogger>;
  let service: OrderService;

  beforeEach(() => {
    repository = createMockRepository();
    auditLogger = createMockAuditLogger();
    service = new OrderService(repository, auditLogger);
  });

  describe('getOrder', () => {
    it('returns an order when it exists', async () => {
      const order = createOrder({ id: 'ord_123' });
      repository._orders.set('ord_123', order);

      const result = await service.getOrder('ord_123');
      expect(result.id).toBe('ord_123');
    });

    // Missing: test for order not found (throws)
  });

  describe('updateStatus', () => {
    it('updates status for a valid transition', async () => {
      repository._orders.set(SAMPLE_PENDING_ORDER.id, { ...SAMPLE_PENDING_ORDER });

      const result = await service.updateStatus(
        SAMPLE_PENDING_ORDER.id,
        'confirmed',
        'Payment received'
      );

      expect(result.status).toBe('confirmed');
      expect(auditLogger.logTransition).toHaveBeenCalledOnce();
    });

    // Missing: test for invalid transition (throws)
    // Missing: test that cancelledAt is set when cancelling
    // Missing: test that updatedAt is refreshed
  });

  describe('getCustomerOrders', () => {
    it('returns orders sorted by date descending', async () => {
      const older = createOrder({
        id: 'ord_old',
        customerEmail: 'test@test.com',
        createdAt: '2024-01-01T00:00:00Z',
      });
      const newer = createOrder({
        id: 'ord_new',
        customerEmail: 'test@test.com',
        createdAt: '2024-06-01T00:00:00Z',
      });
      repository._orders.set('ord_old', older);
      repository._orders.set('ord_new', newer);

      const results = await service.getCustomerOrders('test@test.com');
      expect(results[0].id).toBe('ord_new');
      expect(results[1].id).toBe('ord_old');
    });
  });

  // NOTE: These methods have ZERO tests:
  // - processExternalStatusUpdate
  // - refreshFulfillmentStatus
  // - cancelOrder
});
