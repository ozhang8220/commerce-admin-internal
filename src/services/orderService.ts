import { Order, OrderStatus, OrderStatusTransition } from '../types';
import { parseExternalStatus, deriveFulfillmentStatus, isValidTransition } from '../utils/orderStatusParser';

/**
 * Order service — orchestrates order status management.
 * This is the main coordination layer that other services call into.
 *
 * Has existing tests, but they only cover the happy path.
 * Missing: error cases, edge cases around transitions, concurrent updates.
 */

export interface OrderRepository {
  findById(id: string): Promise<Order | null>;
  save(order: Order): Promise<Order>;
  findByCustomerEmail(email: string): Promise<Order[]>;
}

export interface AuditLogger {
  logTransition(transition: OrderStatusTransition): Promise<void>;
}

export class OrderService {
  constructor(
    private repository: OrderRepository,
    private auditLogger: AuditLogger
  ) {}

  /**
   * Retrieves an order by ID.
   * Throws if the order doesn't exist.
   */
  async getOrder(id: string): Promise<Order> {
    const order = await this.repository.findById(id);
    if (!order) {
      throw new Error(`Order not found: ${id}`);
    }
    return order;
  }

  /**
   * Updates an order's status, validating the transition and logging it.
   */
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

  /**
   * Processes a status update from an external fulfillment provider.
   * Parses the raw status string and applies the transition if valid.
   */
  async processExternalStatusUpdate(
    orderId: string,
    rawExternalStatus: string
  ): Promise<Order> {
    const internalStatus = parseExternalStatus(rawExternalStatus);
    return this.updateStatus(orderId, internalStatus, `External update: ${rawExternalStatus}`);
  }

  /**
   * Recalculates and updates the fulfillment status based on current line items.
   */
  async refreshFulfillmentStatus(orderId: string): Promise<Order> {
    const order = await this.getOrder(orderId);

    const newFulfillmentStatus = deriveFulfillmentStatus(order.lineItems);

    if (newFulfillmentStatus === order.fulfillmentStatus) {
      return order;
    }

    const updatedOrder: Order = {
      ...order,
      fulfillmentStatus: newFulfillmentStatus,
      updatedAt: new Date().toISOString(),
    };

    return this.repository.save(updatedOrder);
  }

  /**
   * Returns all orders for a customer, sorted by most recent first.
   */
  async getCustomerOrders(email: string): Promise<Order[]> {
    const orders = await this.repository.findByCustomerEmail(email);
    return orders.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  /**
   * Cancels an order if it's in a cancellable state.
   * Returns the cancelled order or throws if cancellation isn't possible.
   */
  async cancelOrder(orderId: string, reason: string): Promise<Order> {
    const order = await this.getOrder(orderId);

    if (['cancelled', 'refunded', 'delivered'].includes(order.status)) {
      throw new Error(
        `Cannot cancel order in ${order.status} status`
      );
    }

    return this.updateStatus(orderId, 'cancelled', reason);
  }
}
