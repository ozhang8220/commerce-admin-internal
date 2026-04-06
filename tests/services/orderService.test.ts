import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OrderService, OrderRepository, AuditLogger, isValidTransition } from '../../src/services/orderService';
import { createOrder } from '../helpers/testFactories';

/**
 * Order service tests. Reasonable coverage for a supporting service.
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
    async findByMemberId(memberId: string) {
      return Array.from(orders.values()).filter((o) => o.memberId === memberId);
    },
  };
}

function createMockAuditLogger(): AuditLogger {
  return { logTransition: vi.fn().mockResolvedValue(undefined) };
}

describe('OrderService', () => {
  let repo: ReturnType<typeof createMockRepository>;
  let audit: ReturnType<typeof createMockAuditLogger>;
  let service: OrderService;

  beforeEach(() => {
    repo = createMockRepository();
    audit = createMockAuditLogger();
    service = new OrderService(repo, audit);
  });

  describe('getOrder', () => {
    it('returns an existing order', async () => {
      const order = createOrder({ id: 'ord_1' });
      repo._orders.set('ord_1', order);
      const result = await service.getOrder('ord_1');
      expect(result.id).toBe('ord_1');
    });

    it('throws for a missing order', async () => {
      await expect(service.getOrder('nonexistent')).rejects.toThrow('Order not found');
    });
  });

  describe('updateStatus', () => {
    it('transitions pending -> confirmed', async () => {
      const order = createOrder({ id: 'ord_2', status: 'pending' });
      repo._orders.set('ord_2', order);

      const result = await service.updateStatus('ord_2', 'confirmed', 'Payment OK');
      expect(result.status).toBe('confirmed');
      expect(audit.logTransition).toHaveBeenCalledOnce();
    });

    it('rejects invalid transitions', async () => {
      const order = createOrder({ id: 'ord_3', status: 'delivered' });
      repo._orders.set('ord_3', order);

      await expect(
        service.updateStatus('ord_3', 'pending')
      ).rejects.toThrow('Invalid status transition');
    });
  });

  describe('cancelOrder', () => {
    it('cancels a pending order', async () => {
      const order = createOrder({ id: 'ord_4', status: 'pending' });
      repo._orders.set('ord_4', order);

      const result = await service.cancelOrder('ord_4', 'Customer request');
      expect(result.status).toBe('cancelled');
    });

    it('rejects cancellation of delivered orders', async () => {
      const order = createOrder({ id: 'ord_5', status: 'delivered' });
      repo._orders.set('ord_5', order);

      await expect(
        service.cancelOrder('ord_5', 'Too late')
      ).rejects.toThrow('Cannot cancel');
    });
  });

  describe('isValidTransition', () => {
    it('allows valid transitions', () => {
      expect(isValidTransition('pending', 'confirmed')).toBe(true);
      expect(isValidTransition('confirmed', 'processing')).toBe(true);
      expect(isValidTransition('processing', 'shipped')).toBe(true);
    });

    it('blocks invalid transitions', () => {
      expect(isValidTransition('delivered', 'pending')).toBe(false);
      expect(isValidTransition('refunded', 'confirmed')).toBe(false);
    });

    it('blocks same-status transitions', () => {
      expect(isValidTransition('pending', 'pending')).toBe(false);
    });
  });
});
