import { APP_STRINGS } from '@/constants/strings';
import type { ThemeColors } from '@/theme/tokens';
import type {
  CustomerDisplayStatus,
  CustomerOrderListItem,
} from '@/types/api/otlobin';
import {
  formatProductsCount,
  formatStoresCount,
  formatTimeArabic,
} from '@/utils/formatters';

const dayMonthFormatter = new Intl.DateTimeFormat('ar-EG', {
  day: 'numeric',
  month: 'long',
});

export interface OrderListCardVisuals {
  bg: string;
  borderColor: string;
  orderNumberColor: string;
}

export function formatOrderListDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';

  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isToday) {
    return `${APP_STRINGS.orders.todayLabel} ${formatTimeArabic(iso)}`;
  }

  return dayMonthFormatter.format(date);
}

export function formatOrdersCount(count: number): string {
  if (count === 0) return 'لا توجد طلبات';
  if (count === 1) return 'طلب واحد';
  if (count === 2) return 'طلبان';
  if (count >= 3 && count <= 10) return `${count} طلبات`;
  return `${count} طلبًا`;
}

export function formatOrderSummaryLine(order: CustomerOrderListItem): string {
  const storesText =
    order.storeNames.length > 0
      ? order.storeNames.join(' + ')
      : formatStoresCount(order.stopsCount);
  return `${storesText} • ${formatProductsCount(order.itemsCount)}`;
}

export function getOrderListCardStyle(
  status: CustomerDisplayStatus,
  colors: ThemeColors
): OrderListCardVisuals {
  if (status === 'preparing_order' || status === 'out_for_delivery') {
    return {
      bg: colors.surface.raised,
      borderColor: colors.brand.primary,
      orderNumberColor: colors.brand.primary,
    };
  }

  if (status === 'cancelled') {
    return {
      bg: colors.surface.subtle,
      borderColor: colors.border.default,
      orderNumberColor: colors.text.primary,
    };
  }

  return {
    bg: colors.surface.raised,
    borderColor: colors.border.default,
    orderNumberColor: colors.text.primary,
  };
}
