import { Order, OrderStatus, OrderStatusTransition } from '../types';

/**
 * Order lifecycle management service.
 *
 * Handles order creation, status transitions, and retrieval.
 * Works with an injected repository for persistence.
 */

export interface OrderRepository {
  findById(id: string): Promise<Order | null>;
  save(order: Order): Promise<Order>;
  findByMemberId(memberId: string): Promise<Order[]>;
}

export interface AuditLogger {
  logTransition(transition: OrderStatusTransition): Promise<void>;
}

const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['ready_for_pickup', 'shipped', 'cancelled'],
  ready_for_pickup: ['delivered', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['refunded'],
  cancelled: ['refunded'],
  refunded: [],
};

export function isValidTransition(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return false;
  const allowed = VALID_TRANSITIONS[from];
  return allowed ? allowed.includes(to) : false;
}

export class OrderService {
  constructor(
    private repository: OrderRepository,
    private auditLogger: AuditLogger
  ) {}

  async getOrder(id: string): Promise<Order> {
    const order = await this.repository.findById(id);
    if (!order) {
      throw new Error(`Order not found: ${id}`);
    }
    return order;
  }

  async updateStatus(
    orderId: string,
    newStatus: OrderStatus,
    reason?: string
  ): Promise<Order> {
    const order = await this.getOrder(orderId);

    if (!isValidTransition(order.status, newStatus)) {
      throw new Error(
        `Invalid status transition: ${order.status} -> ${newStatus}`
      );
    }

    const transition: OrderStatusTransition = {
      from: order.status,
      to: newStatus,
      timestamp: new Date().toISOString(),
      reason,
    };

    const updatedOrder: Order = {
      ...order,
      status: newStatus,
      updatedAt: new Date().toISOString(),
      ...(newStatus === 'cancelled' ? { cancelledAt: new Date().toISOString() } : {}),
    };

    const saved = await this.repository.save(updatedOrder);
    await this.auditLogger.logTransition(transition);

    return saved;
  }

  async getMemberOrders(memberId: string): Promise<Order[]> {
    const orders = await this.repository.findByMemberId(memberId);
    return orders.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async cancelOrder(orderId: string, reason: string): Promise<Order> {
    const order = await this.getOrder(orderId);

    const nonCancellable: OrderStatus[] = ['cancelled', 'refunded', 'delivered', 'shipped'];
    if (nonCancellable.includes(order.status)) {
      throw new Error(`Cannot cancel order in "${order.status}" status`);
    }

    return this.updateStatus(orderId, 'cancelled', reason);
  }
}
