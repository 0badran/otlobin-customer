import { UNIT_TYPE_LABELS } from "@/constants/strings";
import type { CatalogVariant } from "@/types/api";

const GENERIC_VARIANT_LABELS = new Set<string>([
  ...Object.values(UNIT_TYPE_LABELS),
  "عبوة 1",
  "بالمبلغ",
  "عبوة بمبلغ",
]);

function normalizeLabel(label: string): string {
  return label
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه");
}

const NORMALIZED_GENERIC_LABELS = new Set(
  Array.from(GENERIC_VARIANT_LABELS, normalizeLabel),
);

/**
 * Returns a subtitle suitable for a single-variant product, or `null` when the
 * label is only a generic default (e.g. "قطعة" / "عبوة") or already appears
 * inside the product name (e.g. "كوكاكولا 330 مل").
 */
export function getSingleVariantSubtitle(
  label: string | null | undefined,
  productName?: string,
): string | null {
  const trimmed = label?.trim();
  if (!trimmed) return null;

  const norm = normalizeLabel(trimmed);
  if (NORMALIZED_GENERIC_LABELS.has(norm)) {
    return null;
  }

  if (productName && normalizeLabel(productName).includes(norm)) {
    return null;
  }

  return trimmed;
}

/**
 * Always preserves the variant label when `variantCount > 1`; otherwise
 * delegates to `getSingleVariantSubtitle`.
 */
export function getVariantDisplayLabel(
  label: string | null | undefined,
  productName?: string,
  variantCount?: number | null,
): string | null {
  const trimmed = label?.trim();
  if (!trimmed) return null;
  if (variantCount != null && variantCount > 1) {
    return trimmed;
  }
  return getSingleVariantSubtitle(trimmed, productName);
}

/**
 * Joins non-empty metadata segments with `" • "`.
 */
export function joinMetaParts(...parts: (string | null | undefined)[]): string {
  return parts
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(" • ");
}

/**
 * Returns the lowest-priced available variant, falling back to the lowest-priced
 * variant overall when none are available.
 */
export function getStartingVariant(
  variants: CatalogVariant[],
): CatalogVariant | undefined {
  const available = variants.filter((variant) => variant.isAvailable);
  const pool = available.length > 0 ? available : variants;
  if (pool.length === 0) return undefined;

  return pool.reduce((cheapest, current) =>
    (current.finalPricePiasters ?? Number.POSITIVE_INFINITY) <
    (cheapest.finalPricePiasters ?? Number.POSITIVE_INFINITY)
      ? current
      : cheapest,
  );
}
