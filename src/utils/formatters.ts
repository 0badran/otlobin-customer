import { getCalendars } from 'expo-localization';

// Hoisted Intl formatters for performance (created once at module load).
const numberFormatter = new Intl.NumberFormat('ar-EG', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const distanceKmFormatter = new Intl.NumberFormat('ar-EG', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

const dateFormatter = new Intl.DateTimeFormat('ar-EG', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});

const dateTimeFormatter12h = new Intl.DateTimeFormat('ar-EG', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
});

const dateTimeFormatter24h = new Intl.DateTimeFormat('ar-EG', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const timeFormatter12h = new Intl.DateTimeFormat('ar-EG', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
});

const timeFormatter24h = new Intl.DateTimeFormat('ar-EG', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/**
 * Reads the user's device 24-hour clock preference from OS settings via expo-localization.
 * Defaults to false (12-hour Arabic format) if unavailable.
 */
export function deviceUses24HourClock(): boolean {
  try {
    return getCalendars()[0]?.uses24hourClock === true;
  } catch {
    return false;
  }
}

/**
 * Formats integer piasters (1 EGP = 100 piasters) to Arabic currency display.
 */
export function formatPricePiasters(piasters: number | null | undefined): string {
  if (piasters === null || piasters === undefined) {
    return '—';
  }
  const egp = piasters / 100;
  return `${numberFormatter.format(egp)} ج.م`;
}

export function formatRating(ratingAvg: number): string {
  return ratingAvg > 0 ? ratingAvg.toFixed(1) : 'جديد';
}

/**
 * Formats integer distance in meters to compact Arabic distance string.
 */
export function formatDistanceMeters(meters: number | null | undefined): string | null {
  if (meters === null || meters === undefined || !Number.isFinite(meters) || meters < 0) {
    return null;
  }
  if (meters < 1000) {
    return `${Math.round(meters)} م`;
  }
  return `${distanceKmFormatter.format(meters / 1000)} كم`;
}

/**
 * Formats an ETA range in minutes into Arabic display text.
 */
export function formatEtaRange(min: number, max: number): string {
  if (min === max) {
    return `خلال ${numberFormatter.format(min)} دقيقة`;
  }
  return `خلال ${numberFormatter.format(min)} - ${numberFormatter.format(max)} دقيقة`;
}

export function formatTimeArabic(
  iso: string | null | undefined,
  uses24Hour?: boolean | null
): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const use24 = uses24Hour ?? deviceUses24HourClock();
  return (use24 ? timeFormatter24h : timeFormatter12h).format(date);
}

export function formatDateArabic(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return dateFormatter.format(date);
}

export function formatDateTimeArabic(
  iso: string | null | undefined,
  uses24Hour?: boolean | null
): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const use24 = uses24Hour ?? deviceUses24HourClock();
  return (use24 ? dateTimeFormatter24h : dateTimeFormatter12h).format(date);
}

/**
 * Formats a 24-hour "HH:MM" Cairo time string using the user's device 12h/24h setting.
 */
export function formatWorkingHourTime(
  time24: string,
  uses24Hour?: boolean | null
): string {
  return formatStoreClockTime(time24, uses24Hour) ?? time24;
}

export function resolveImageUrl(url: string | null | undefined, baseUrl: string): string | null {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const normalizedPath = url.startsWith('/') ? url : `/${url}`;
  return `${normalizedBase}${normalizedPath}`;
}

export function formatStoresCount(count: number): string {
  if (count === 0) return 'لا توجد محلات';
  if (count === 1) return 'محل واحد';
  if (count === 2) return 'محلان';
  if (count >= 3 && count <= 10) return `${count} محلات`;
  return `${count} محلًا`;
}

export function formatProductsCount(count: number): string {
  if (count === 0) return 'لا توجد منتجات';
  if (count === 1) return 'منتج واحد';
  if (count === 2) return 'منتجان';
  if (count >= 3 && count <= 10) return `${count} منتجات`;
  return `${count} منتجًا`;
}

export function formatRelativeTimeArabic(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';

  const diffMin = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMin < 1) return 'الآن';
  if (diffMin === 1) return 'منذ دقيقة';
  if (diffMin === 2) return 'منذ دقيقتين';
  if (diffMin <= 10) return `منذ ${diffMin} دقائق`;
  if (diffMin < 60) return `منذ ${diffMin} دقيقة`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours === 1) return 'منذ ساعة';
  if (diffHours === 2) return 'منذ ساعتين';
  if (diffHours <= 10) return `منذ ${diffHours} ساعات`;
  if (diffHours < 24) return `منذ ${diffHours} ساعة`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'أمس';
  if (diffDays === 2) return 'منذ يومين';
  if (diffDays <= 10) return `منذ ${diffDays} أيام`;

  return formatDateArabic(iso);
}

const arabicIntFormatter = new Intl.NumberFormat('ar-EG', {
  useGrouping: false,
  maximumFractionDigits: 0,
});

const arabicTwoDigitFormatter = new Intl.NumberFormat('ar-EG', {
  minimumIntegerDigits: 2,
  useGrouping: false,
  maximumFractionDigits: 0,
});

const arabicRatingFormatter = new Intl.NumberFormat('ar-EG', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/**
 * Formats a 24-hour "HH:MM" time string according to the device's 12h/24h clock preference.
 * Examples (12h): "00:00" -> "١٢:٠٠ ص", "02:00" -> "٢:٠٠ ص", "23:00" -> "١١:٠٠ م".
 * Examples (24h): "00:00" -> "٠٠:٠٠", "02:00" -> "٠٢:٠٠", "23:00" -> "٢٣:٠٠".
 */
export function formatStoreClockTime(
  time24: string | null | undefined,
  uses24Hour?: boolean | null
): string | null {
  if (!time24) return null;
  const [hStr, mStr] = time24.trim().split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (
    !Number.isInteger(h) ||
    !Number.isInteger(m) ||
    h < 0 ||
    h > 23 ||
    m < 0 ||
    m > 59
  ) {
    return null;
  }
  const use24 = uses24Hour ?? deviceUses24HourClock();
  if (use24) {
    return `${arabicTwoDigitFormatter.format(h)}:${arabicTwoDigitFormatter.format(m)}`;
  }
  const period = h >= 12 ? 'م' : 'ص';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${arabicIntFormatter.format(h12)}:${arabicTwoDigitFormatter.format(m)} ${period}`;
}

/**
 * Converts a 24-hour "HH:MM" time string into Arabic 12-hour format with Arabic-Indic digits.
 */
export function formatArabicTime12h(time24: string | null | undefined): string | null {
  return formatStoreClockTime(time24, false);
}

export function formatStoreRatingCount(count: number): string {
  return arabicIntFormatter.format(count);
}

export function formatStoreRatingValue(ratingAvg: number): string {
  return arabicRatingFormatter.format(ratingAvg);
}

export function formatArabicPercent(value: number): string {
  return `${arabicIntFormatter.format(Math.round(value))}٪`;
}

/**
 * Formats a delivery area name with "بالقرب من " prefix when matched by nearest active area.
 */
export function formatDeliveryAreaLabel(
  areaName: string | null | undefined,
  matchType?: 'direct' | 'nearest' | null
): string {
  if (!areaName) return '';
  return matchType === 'nearest' ? `بالقرب من ${areaName}` : areaName;
}
