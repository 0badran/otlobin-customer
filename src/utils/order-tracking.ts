import type Ionicons from '@expo/vector-icons/Ionicons';

import { APP_STRINGS, DISPLAY_STATUS_LABELS } from '@/constants/strings';
import type { ThemeColors } from '@/theme/tokens';
import type {
  AddressSnapshot,
  CustomerDisplayStatus,
  OrderDetailResponse,
  OrderDetailStop,
  OrderTrackingResponse,
  TrackingMetrics,
} from '@/types/api/otlobin';
import {
  formatDistanceMeters,
  formatEtaRange,
  formatPricePiasters,
  formatTimeArabic,
} from '@/utils/formatters';

export type StepState = 'completed' | 'active' | 'upcoming' | 'danger' | 'warning';

export interface TimelineStepItem {
  key: string;
  title: string;
  subtitles: string[];
  state: StepState;
  icon: keyof typeof Ionicons.glyphMap;
  timestamp: string;
}

export interface TrackingHeroConfig {
  bg: string;
  accent: string;
  pillText: string;
  headline: string;
  icon: keyof typeof Ionicons.glyphMap;
  animateIcon: boolean;
}

export function isEndedCustomerOrderStatus(status: CustomerDisplayStatus): boolean {
  return (
    status === 'delivered' ||
    status === 'cancelled' ||
    status === 'returning' ||
    status === 'returned'
  );
}

export function buildTimelineTimeMap(
  timeline?: OrderTrackingResponse['timeline']
): Map<CustomerDisplayStatus, string> {
  const map = new Map<CustomerDisplayStatus, string>();
  if (!timeline) return map;
  for (const entry of timeline) {
    if (!map.has(entry.displayStatus)) {
      map.set(entry.displayStatus, formatTimeArabic(entry.at));
    }
  }
  return map;
}

export function buildTrackingAddressLine(snapshot?: AddressSnapshot): string | null {
  if (!snapshot) return null;
  const parts = [snapshot.areaNameAr, snapshot.street];
  if (snapshot.building) {
    parts.push(`${APP_STRINGS.addresses.buildingField} ${snapshot.building}`);
  }
  return parts.filter(Boolean).join('، ');
}

export function buildTrackingStoreNamesLine(stops?: OrderDetailStop[]): string | null {
  if (!stops || stops.length === 0) return null;
  const activeStops = stops.filter(
    (s) =>
      s.status !== 'customer_cancelled' &&
      s.status !== 'rejected' &&
      s.status !== 'emergency_cancelled'
  );
  const list = activeStops.length > 0 ? activeStops : stops;
  return list.map((s) => s.storeName).join('، ');
}

function getStoresDistanceText(metrics?: TrackingMetrics): string | null {
  if (!metrics || metrics.distanceMode !== 'stores_range') {
    return null;
  }

  if (metrics.distanceMeters !== null) {
    const formatted = formatDistanceMeters(metrics.distanceMeters);
    return formatted ? `${APP_STRINGS.orders.storeAwayPrefix} ${formatted}` : null;
  }

  if (metrics.distanceRangeMeters !== null) {
    const { min, max } = metrics.distanceRangeMeters;
    const minFormatted = formatDistanceMeters(min);
    const maxFormatted = formatDistanceMeters(max);
    if (!minFormatted || !maxFormatted) {
      return null;
    }
    if (min === max) {
      return `${APP_STRINGS.orders.storeAwayPrefix} ${minFormatted}`;
    }
    return `${APP_STRINGS.orders.storesRangePrefix} ${minFormatted} ${APP_STRINGS.orders.storesRangeTo} ${maxFormatted}`;
  }

  return null;
}

function getDriverDistanceText(metrics?: TrackingMetrics): string | null {
  if (!metrics || metrics.distanceMode !== 'driver_to_customer' || metrics.distanceMeters === null) {
    return null;
  }
  const formatted = formatDistanceMeters(metrics.distanceMeters);
  return formatted ? `${APP_STRINGS.orders.driverAwayPrefix} ${formatted}` : null;
}

export function buildTrackingTimelineSteps(params: {
  trackingData?: OrderTrackingResponse;
  orderDetail?: OrderDetailResponse;
  storeNamesLine: string | null;
  timelineTimeByStatus: Map<CustomerDisplayStatus, string>;
}): TimelineStepItem[] {
  const { trackingData, orderDetail, storeNamesLine, timelineTimeByStatus } = params;
  if (!trackingData) return [];

  const displayStatus = trackingData.order.displayStatus;
  const createdAtTime = formatTimeArabic(orderDetail?.order.createdAt);
  const preparingTime = timelineTimeByStatus.get('preparing_order') ?? '';
  const outForDeliveryTime = timelineTimeByStatus.get('out_for_delivery') ?? '';
  const deliveredTime =
    timelineTimeByStatus.get('delivered') ??
    formatTimeArabic(orderDetail?.order.deliveredAt);

  const storesDistance = getStoresDistanceText(trackingData.trackingMetrics);
  const driverDistance = getDriverDistanceText(trackingData.trackingMetrics);

  const preparingSubtitles = [storeNamesLine, storesDistance].filter(
    (line): line is string => Boolean(line)
  );
  const outForDeliverySubtitles = [driverDistance].filter(
    (line): line is string => Boolean(line)
  );
  const codSubtitle =
    orderDetail?.order.totalCustomerDuePiasters !== undefined
      ? `${APP_STRINGS.orders.codPaymentPrefix} • ${formatPricePiasters(
          orderDetail.order.totalCustomerDuePiasters
        )}`
      : APP_STRINGS.orders.codPaymentPrefix;

  if (
    displayStatus === 'cancelled' ||
    displayStatus === 'returning' ||
    displayStatus === 'returned'
  ) {
    const result: TimelineStepItem[] = [
      {
        key: 'confirmed',
        title: APP_STRINGS.orders.orderConfirmedStep,
        subtitles: [APP_STRINGS.orders.orderConfirmedSubtitle],
        state: 'completed',
        icon: 'checkmark',
        timestamp: createdAtTime,
      },
    ];

    if (timelineTimeByStatus.has('preparing_order')) {
      result.push({
        key: 'preparing_order',
        title: APP_STRINGS.orders.preparingCompletedStep,
        subtitles: storeNamesLine ? [storeNamesLine] : [],
        state: 'completed',
        icon: 'checkmark',
        timestamp: preparingTime,
      });
    }

    if (timelineTimeByStatus.has('out_for_delivery')) {
      result.push({
        key: 'out_for_delivery',
        title: APP_STRINGS.orders.outForDeliveryStep,
        subtitles: [],
        state: 'completed',
        icon: 'checkmark',
        timestamp: outForDeliveryTime,
      });
    }

    result.push({
      key: displayStatus,
      title: DISPLAY_STATUS_LABELS[displayStatus],
      subtitles:
        displayStatus === 'cancelled' && orderDetail?.order.cancelReason
          ? [orderDetail.order.cancelReason]
          : [],
      state: displayStatus === 'returning' ? 'warning' : 'danger',
      icon: displayStatus === 'cancelled' ? 'close-outline' : 'return-up-back-outline',
      timestamp:
        timelineTimeByStatus.get(displayStatus) ??
        formatTimeArabic(orderDetail?.order.cancelledAt),
    });

    return result;
  }

  if (displayStatus === 'action_required') {
    return [
      {
        key: 'confirmed',
        title: APP_STRINGS.orders.orderConfirmedStep,
        subtitles: [APP_STRINGS.orders.orderConfirmedSubtitle],
        state: 'completed',
        icon: 'checkmark',
        timestamp: createdAtTime,
      },
      {
        key: 'action_required',
        title: DISPLAY_STATUS_LABELS.action_required,
        subtitles: [APP_STRINGS.orders.actionRequiredHeadline],
        state: 'warning',
        icon: 'alert-outline',
        timestamp: timelineTimeByStatus.get('action_required') ?? '',
      },
      {
        key: 'preparing_order',
        title: APP_STRINGS.orders.preparingStep,
        subtitles: preparingSubtitles,
        state: 'upcoming',
        icon: 'storefront-outline',
        timestamp: '',
      },
      {
        key: 'out_for_delivery',
        title: APP_STRINGS.orders.outForDeliveryStep,
        subtitles: outForDeliverySubtitles,
        state: 'upcoming',
        icon: 'bicycle-outline',
        timestamp: '',
      },
      {
        key: 'delivered',
        title: APP_STRINGS.orders.deliveredStep,
        subtitles: [codSubtitle],
        state: 'upcoming',
        icon: 'home-outline',
        timestamp: '',
      },
    ];
  }

  const stageRank: Record<
    Extract<
      CustomerDisplayStatus,
      'awaiting_stores' | 'preparing_order' | 'out_for_delivery' | 'delivered'
    >,
    number
  > = {
    awaiting_stores: 1,
    preparing_order: 1,
    out_for_delivery: 2,
    delivered: 3,
  };

  const currentRank = stageRank[displayStatus];

  return [
    {
      key: 'confirmed',
      title: APP_STRINGS.orders.orderConfirmedStep,
      subtitles: [APP_STRINGS.orders.orderConfirmedSubtitle],
      state: currentRank === 0 ? 'active' : 'completed',
      icon: currentRank === 0 ? 'receipt-outline' : 'checkmark',
      timestamp: createdAtTime,
    },
    {
      key: 'preparing_order',
      title:
        currentRank > 1
          ? APP_STRINGS.orders.preparingCompletedStep
          : APP_STRINGS.orders.preparingStep,
      subtitles: preparingSubtitles,
      state: currentRank > 1 ? 'completed' : currentRank === 1 ? 'active' : 'upcoming',
      icon: currentRank > 1 ? 'checkmark' : 'storefront-outline',
      timestamp: preparingTime,
    },
    {
      key: 'out_for_delivery',
      title: APP_STRINGS.orders.outForDeliveryStep,
      subtitles: outForDeliverySubtitles,
      state: currentRank > 2 ? 'completed' : currentRank === 2 ? 'active' : 'upcoming',
      icon: currentRank > 2 ? 'checkmark' : 'bicycle-outline',
      timestamp: outForDeliveryTime,
    },
    {
      key: 'delivered',
      title: APP_STRINGS.orders.deliveredStep,
      subtitles: [codSubtitle],
      state: currentRank >= 3 ? 'completed' : 'upcoming',
      icon: currentRank >= 3 ? 'checkmark' : 'home-outline',
      timestamp: deliveredTime,
    },
  ];
}

export function buildTrackingHeroConfig(params: {
  order: OrderTrackingResponse['order'];
  trackingMetrics?: TrackingMetrics;
  colors: ThemeColors;
}): TrackingHeroConfig {
  const { order, trackingMetrics, colors } = params;
  const displayStatus = order.displayStatus;

  if (displayStatus === 'delivered') {
    return {
      bg: colors.status.successSoft,
      accent: colors.status.success,
      pillText: DISPLAY_STATUS_LABELS.delivered,
      headline: APP_STRINGS.orders.deliveredHeadline,
      icon: 'checkmark-circle-outline',
      animateIcon: false,
    };
  }

  if (displayStatus === 'cancelled') {
    return {
      bg: colors.orderStatus.cancelled.bg,
      accent: colors.orderStatus.cancelled.text,
      pillText: DISPLAY_STATUS_LABELS.cancelled,
      headline: APP_STRINGS.orders.cancelledHeadline,
      icon: 'close-circle-outline',
      animateIcon: false,
    };
  }

  if (displayStatus === 'returning' || displayStatus === 'returned') {
    const palette = colors.orderStatus[displayStatus];
    return {
      bg: palette.bg,
      accent: palette.text,
      pillText: DISPLAY_STATUS_LABELS[displayStatus],
      headline:
        displayStatus === 'returning'
          ? APP_STRINGS.orders.returningHeadline
          : APP_STRINGS.orders.returnedHeadline,
      icon: 'return-up-back-outline',
      animateIcon: displayStatus === 'returning',
    };
  }

  const etaRange = trackingMetrics?.etaRangeMinutes ?? null;

  let headline: string =
    displayStatus === 'action_required'
      ? APP_STRINGS.orders.actionRequiredHeadline
      : APP_STRINGS.orders.preparingHeadline;

  if (etaRange) {
    headline = `${APP_STRINGS.orders.arrivesPrefix} ${formatEtaRange(
      etaRange.min,
      etaRange.max
    )}`;
  } else if (order.estimatedDeliveryAt) {
    const formattedEta = formatTimeArabic(order.estimatedDeliveryAt);
    if (formattedEta) {
      headline = `${APP_STRINGS.store.estimatedDelivery}: ${formattedEta}`;
    }
  }

  const pillText =
    displayStatus === 'out_for_delivery'
      ? APP_STRINGS.orders.outForDeliveryBadge
      : DISPLAY_STATUS_LABELS[displayStatus];

  const icon: keyof typeof Ionicons.glyphMap =
    displayStatus === 'out_for_delivery'
      ? 'bicycle-outline'
      : displayStatus === 'action_required'
        ? 'alert-circle-outline'
        : 'storefront-outline';

  return {
    bg: colors.brand.primarySoft,
    accent: colors.brand.primary,
    pillText,
    headline,
    icon,
    animateIcon: true,
  };
}
