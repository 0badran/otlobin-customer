import type Ionicons from '@expo/vector-icons/Ionicons';

import { APP_STRINGS, DISPLAY_STATUS_LABELS } from '@/constants/strings';
import type { ThemeColors } from '@/theme/tokens';
import type {
  CustomerOrder,
  CustomerOrderItem,
  StopStatus,
} from '@/types/api/otlobin';
import { formatDateTimeArabic } from '@/utils/formatters';
import { getVariantDisplayLabel } from '@/utils/variant-label';

export interface OrderStatusBannerConfig {
  bg: string;
  border: string;
  accent: string;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  lines: string[];
}

export function getStopStatusColor(status: StopStatus, colors: ThemeColors): string {
  switch (status) {
    case 'accepted':
    case 'picked_up':
      return colors.status.success;
    case 'driver_arrived':
      return colors.brand.primary;
    case 'awaiting_store':
    case 'returning':
      return colors.status.warning;
    case 'returned':
    case 'rejected':
    case 'timed_out':
    case 'emergency_cancelled':
    case 'customer_cancelled':
      return colors.status.danger;
  }
}

export function isDroppedStopStatus(status: StopStatus): boolean {
  return (
    status === 'rejected' ||
    status === 'timed_out' ||
    status === 'emergency_cancelled' ||
    status === 'customer_cancelled'
  );
}

export function formatDeliveryFeeWithStopsLabel(stopsCount: number): string {
  if (stopsCount <= 1) {
    return `${APP_STRINGS.cart.deliveryFee} (محطة واحدة)`;
  }
  if (stopsCount === 2) {
    return `${APP_STRINGS.cart.deliveryFee} (محطتين)`;
  }
  if (stopsCount >= 3 && stopsCount <= 10) {
    return `${APP_STRINGS.cart.deliveryFee} (${stopsCount} محطات)`;
  }
  return `${APP_STRINGS.cart.deliveryFee} (${stopsCount} محطة)`;
}

export function formatOrderItemLabel(item: CustomerOrderItem): string {
  const variant = getVariantDisplayLabel(
    item.variantLabelSnapshot,
    item.productNameSnapshot,
    item.variantCount
  );
  if (variant) {
    return `${item.quantity} × ${item.productNameSnapshot} (${variant})`;
  }
  return `${item.quantity} × ${item.productNameSnapshot}`;
}

export function buildOrderStatusBannerConfig(
  order: CustomerOrder,
  colors: ThemeColors
): OrderStatusBannerConfig | null {
  if (order.displayStatus !== 'cancelled') {
    return null;
  }

  const lines: string[] = [];
  if (order.cancelReason?.trim()) {
    lines.push(`${APP_STRINGS.orders.cancelReasonPrefix} ${order.cancelReason.trim()}`);
  }
  if (order.cancelledAt) {
    lines.push(
      `${APP_STRINGS.orders.cancelledAtPrefix} ${formatDateTimeArabic(order.cancelledAt)}`
    );
  }

  return {
    bg: colors.status.dangerSoft,
    border: colors.status.dangerSoft,
    accent: colors.status.danger,
    icon: 'close-circle-outline',
    title: DISPLAY_STATUS_LABELS.cancelled,
    lines,
  };
}
