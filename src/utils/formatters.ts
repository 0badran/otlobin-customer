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

const dateTimeFormatter = new Intl.DateTimeFormat('ar-EG', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const timeFormatter = new Intl.DateTimeFormat('ar-EG', {
  hour: '2-digit',
  minute: '2-digit',
});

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

export function formatTimeArabic(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return timeFormatter.format(date);
}

export function formatDateArabic(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return dateFormatter.format(date);
}

export function formatDateTimeArabic(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return dateTimeFormatter.format(date);
}

/**
 * Converts 24-hour "HH:MM" Cairo time string into readable Arabic 12h time.
 */
export function formatWorkingHourTime(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return time24;
  const period = h >= 12 ? 'م' : 'ص';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const mm = String(m).padStart(2, '0');
  return `${h12}:${mm} ${period}`;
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
