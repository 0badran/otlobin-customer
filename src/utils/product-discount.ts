import { APP_STRINGS } from "@/constants/strings";
import type { DiscountType } from "@/types/api";
import {
  formatArabicPercent,
  formatDateTimeArabic,
  formatPricePiasters,
  formatStoreRatingCount,
} from "@/utils/formatters";

const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;

export interface ProductDiscountInput {
  pricePiasters: number | null;
  finalPricePiasters: number | null;
  discountType: DiscountType | null;
  discountValue: number | null;
  discountEndsAt: string | null;
}

export function isProductDiscountActive(
  input: ProductDiscountInput,
  nowMs: number = Date.now(),
): boolean {
  if (
    !input.discountType ||
    input.discountType === "none" ||
    input.discountValue === null ||
    input.discountValue <= 0 ||
    input.pricePiasters === null ||
    input.finalPricePiasters === null
  ) {
    return false;
  }
  if (input.finalPricePiasters >= input.pricePiasters) {
    return false;
  }
  if (input.discountEndsAt) {
    const endsAtMs = new Date(input.discountEndsAt).getTime();
    if (!Number.isNaN(endsAtMs) && endsAtMs <= nowMs) {
      return false;
    }
  }
  return true;
}

export function getProductDiscountLabel(
  input: ProductDiscountInput,
  nowMs: number = Date.now(),
): string | null {
  if (
    !isProductDiscountActive(input, nowMs) ||
    input.pricePiasters === null ||
    input.finalPricePiasters === null ||
    input.discountValue === null
  ) {
    return null;
  }

  if (input.discountType === "percentage") {
    const pct = Math.min(100, Math.round(input.discountValue));
    if (pct >= 1) {
      return `${APP_STRINGS.store.discountPrefix} ${formatArabicPercent(pct)}`;
    }
    return APP_STRINGS.store.offerSingleBadge;
  }

  const savedPiasters = input.pricePiasters - input.finalPricePiasters;
  if (savedPiasters > 0) {
    return `${APP_STRINGS.store.discountPrefix} ${formatPricePiasters(savedPiasters)}`;
  }

  return APP_STRINGS.store.offerSingleBadge;
}

export function getSearchPriceDiscountLabel(
  pricePiasters: number | null,
  startingPricePiasters: number | null,
): string | null {
  if (
    pricePiasters === null ||
    startingPricePiasters === null ||
    !Number.isFinite(pricePiasters) ||
    pricePiasters <= 0 ||
    startingPricePiasters >= pricePiasters
  ) {
    return null;
  }
  const savedPiasters = pricePiasters - startingPricePiasters;
  const pct = Math.round((savedPiasters / pricePiasters) * 100);
  if (pct >= 1) {
    return `${APP_STRINGS.store.discountPrefix} ${formatArabicPercent(pct)}`;
  }
  return `${APP_STRINGS.store.discountPrefix} ${formatPricePiasters(savedPiasters)}`;
}

/**
 * Full date/time label for product details screen.
 */
export function getDiscountEndsLabel(
  discountEndsAt: string | null | undefined,
  uses24Hour?: boolean | null,
  short = false,
  nowMs: number = Date.now(),
): string | null {
  if (!discountEndsAt) return null;
  const endsAtMs = new Date(discountEndsAt).getTime();
  if (Number.isNaN(endsAtMs) || endsAtMs <= nowMs) return null;
  const prefix = short
    ? APP_STRINGS.product.discountEndsShortPrefix
    : APP_STRINGS.product.discountEndsPrefix;
  return `${prefix} ${formatDateTimeArabic(discountEndsAt, uses24Hour)}`;
}

/**
 * Compact relative countdown for product cards.
 * Shown ONLY when less than 48 hours remain (e.g. "ينتهي غداً" / "ينتهي خلال ٥ ساعات").
 */
export function getDiscountEndsSoonLabel(
  discountEndsAt: string | null | undefined,
  nowMs: number = Date.now(),
): string | null {
  if (!discountEndsAt) return null;
  const endsAtMs = new Date(discountEndsAt).getTime();
  if (Number.isNaN(endsAtMs)) return null;

  const diffMs = endsAtMs - nowMs;
  if (diffMs <= 0 || diffMs >= FORTY_EIGHT_HOURS_MS) {
    return null;
  }

  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) {
    return "هيخلص قريب";
  }
  if (diffMin < 60) {
    if (diffMin === 1) return "هيخلص خلال دقيقة";
    if (diffMin === 2) return "هيخلص خلال دقيقتين";
    const num = formatStoreRatingCount(diffMin);
    return diffMin <= 10
      ? `هيخلص خلال ${num} دقايق`
      : `هيخلص خلال ${num} دقيقة`;
  }

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours >= 24) {
    return "هيخلص بكرة";
  }
  if (diffHours === 1) return "هيخلص خلال ساعة";
  if (diffHours === 2) return "هيخلص خلال ساعتين";
  const num = formatStoreRatingCount(diffHours);
  return diffHours <= 10 ? `هيخلص خلال ${num} ساعات` : `هيخلص خلال ${num} ساعة`;
}
