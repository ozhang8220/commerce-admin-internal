import React from 'react';
import { OrderStatus } from '../types';

/**
 * Renders a colored status badge for an order.
 * Used throughout the admin dashboard.
 */

interface OrderStatusBadgeProps {
  status: OrderStatus;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}

const STATUS_COLORS: Record<OrderStatus, { bg: string; text: string }> = {
  pending: { bg: '#FEF3C7', text: '#92400E' },
  confirmed: { bg: '#DBEAFE', text: '#1E40AF' },
  processing: { bg: '#E0E7FF', text: '#3730A3' },
  shipped: { bg: '#D1FAE5', text: '#065F46' },
  delivered: { bg: '#A7F3D0', text: '#047857' },
  cancelled: { bg: '#FEE2E2', text: '#991B1B' },
  refunded: { bg: '#F3E8FF', text: '#6B21A8' },
  partially_refunded: { bg: '#F3E8FF', text: '#6B21A8' },
  on_hold: { bg: '#FED7AA', text: '#9A3412' },
  failed: { bg: '#FECACA', text: '#DC2626' },
};

const STATUS_ICONS: Record<OrderStatus, string> = {
  pending: '⏳',
  confirmed: '✓',
  processing: '⚙️',
  shipped: '📦',
  delivered: '✅',
  cancelled: '✗',
  refunded: '↩',
  partially_refunded: '↩',
  on_hold: '⏸',
  failed: '⚠',
};

const SIZE_STYLES = {
  sm: { fontSize: '11px', padding: '2px 6px' },
  md: { fontSize: '13px', padding: '4px 10px' },
  lg: { fontSize: '15px', padding: '6px 14px' },
};

function formatStatusLabel(status: OrderStatus): string {
  return status
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export const OrderStatusBadge: React.FC<OrderStatusBadgeProps> = ({
  status,
  size = 'md',
  showIcon = true,
}) => {
  const colors = STATUS_COLORS[status] || STATUS_COLORS.pending;
  const icon = STATUS_ICONS[status];
  const sizeStyle = SIZE_STYLES[size];

  return (
    <span
      data-testid="order-status-badge"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        borderRadius: '9999px',
        fontWeight: 600,
        backgroundColor: colors.bg,
        color: colors.text,
        ...sizeStyle,
      }}
    >
      {showIcon && icon && <span aria-hidden="true">{icon}</span>}
      {formatStatusLabel(status)}
    </span>
  );
};
