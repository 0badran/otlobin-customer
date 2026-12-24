import { APP_STRINGS } from '@/constants/strings';
import {
  formatArabicPercent,
  formatStoreClockTime,
  formatStoreRatingCount,
  formatStoreRatingValue,
} from '@/utils/formatters';

export interface StoreMetaInput {
  isOpen: boolean;
  ratingAvg: number;
  ratingCount: number;
  isNew?: boolean;
  closesAt?: string | null;
  opensAt?: string | null;
  opensInDays?: number | null;
  hasOffers?: boolean;
  maxDiscountPercent?: number | null;
}

export interface StoreRatingDisplay {
  type: 'rating' | 'new';
  text: string;
}

export function getStoreRatingDisplay(
  store: Pick<StoreMetaInput, 'ratingAvg' | 'ratingCount' | 'isNew'>
): StoreRatingDisplay | null {
  if (store.ratingCount >= 1) {
    return {
      type: 'rating',
      text: `${formatStoreRatingValue(store.ratingAvg)} (${formatStoreRatingCount(store.ratingCount)})`,
    };
  }
  if (store.isNew === true) {
    return {
      type: 'new',
      text: APP_STRINGS.store.newBadge,
    };
  }
  return null;
}

export function getStoreScheduleLabel(
  store: Pick<StoreMetaInput, 'isOpen' | 'closesAt' | 'opensAt' | 'opensInDays'>,
  uses24Hour?: boolean | null
): string | null {
  if (store.isOpen && store.closesAt) {
    const formatted = formatStoreClockTime(store.closesAt, uses24Hour);
    return formatted ? `${APP_STRINGS.store.closesAtPrefix} ${formatted}` : null;
  }

  if (!store.isOpen && store.opensAt) {
    const formatted = formatStoreClockTime(store.opensAt, uses24Hour);
    if (!formatted) return null;
    if (store.opensInDays === 0) {
      return `${APP_STRINGS.store.opensTodayPrefix} ${formatted}`;
    }
    if (store.opensInDays === 1) {
      return `${APP_STRINGS.store.opensTomorrowPrefix} ${formatted}`;
    }
    return APP_STRINGS.store.opensSoon;
  }

  return null;
}

export function getStoreOfferLabel(
  store: Pick<StoreMetaInput, 'hasOffers' | 'maxDiscountPercent'>
): string | null {
  if (store.hasOffers !== true) {
    return null;
  }
  if (
    typeof store.maxDiscountPercent === 'number' &&
    Number.isFinite(store.maxDiscountPercent) &&
    store.maxDiscountPercent >= 1
  ) {
    return `${APP_STRINGS.store.discountUpToPrefix} ${formatArabicPercent(store.maxDiscountPercent)}`;
  }
  return APP_STRINGS.store.offersBadge;
}
