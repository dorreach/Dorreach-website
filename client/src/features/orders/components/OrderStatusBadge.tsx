import React from 'react';
import { Badge } from '../../../shared/components';
import { useTranslation } from '../../../i18n';
import type { OrderStatus, PaymentStatus } from '../types';

const STATUS_LABELS: Record<OrderStatus, string> = {
  PAYMENT_PENDING: 'Payment Pending',
  PLACED: 'Order Placed',
  CONFIRMED: 'Confirmed',
  PROCESSING: 'Processing',
  PACKED: 'Packed',
  READY_TO_SHIP: 'Ready to Ship',
  SHIPMENT_CREATED: 'Shipment Created',
  PICKED_UP: 'Picked Up',
  SHIPPED: 'Shipped',
  IN_TRANSIT: 'In Transit',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
  DELIVERY_FAILED: 'Delivery Failed',
  RTO_INITIATED: 'RTO Initiated',
  RETURNED: 'Returned',
  CANCELLED: 'Cancelled',
};

export const OrderStatusBadge: React.FC<{ status: OrderStatus }> = ({ status }) => {
  const { t } = useTranslation();
  const label = t(`orderStatus.${status}`, undefined, STATUS_LABELS[status] || status);
  switch (status) {
    case 'PAYMENT_PENDING':
      return <Badge tone="amber">{label}</Badge>;
    case 'PLACED':
      return <Badge tone="gold">{label}</Badge>;
    case 'CONFIRMED':
    case 'PROCESSING':
      return <Badge tone="blue">{label}</Badge>;
    case 'PACKED':
    case 'READY_TO_SHIP':
      return <Badge tone="amber">{label}</Badge>;
    case 'SHIPMENT_CREATED':
    case 'PICKED_UP':
    case 'SHIPPED':
    case 'IN_TRANSIT':
    case 'OUT_FOR_DELIVERY':
      return <Badge tone="forest">{label}</Badge>;
    case 'DELIVERED':
      return <Badge tone="green">{label}</Badge>;
    case 'DELIVERY_FAILED':
    case 'RTO_INITIATED':
    case 'RETURNED':
    case 'CANCELLED':
      return <Badge tone="rose">{label}</Badge>;
    default:
      return <Badge tone="gold">{label}</Badge>;
  }
};

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Pending',
  AUTHORIZED: 'Authorized',
  PAID: 'Paid',
  FAILED: 'Failed',
  REFUNDED: 'Refunded',
  PARTIALLY_REFUNDED: 'Partially Refunded',
};

export const PaymentStatusBadge: React.FC<{ status: PaymentStatus }> = ({ status }) => {
  const { t } = useTranslation();
  const fallback = PAYMENT_STATUS_LABELS[status] || status.replace(/_/g, ' ');
  const label = t(`orderStatus.${status}`, undefined, fallback);
  switch (status) {
    case 'PAID':
      return <Badge tone="green">{label}</Badge>;
    case 'AUTHORIZED':
    case 'REFUNDED':
    case 'PARTIALLY_REFUNDED':
      return <Badge tone="blue">{label}</Badge>;
    case 'FAILED':
      return <Badge tone="rose">{label}</Badge>;
    default:
      return <Badge tone="amber">{label}</Badge>;
  }
};
