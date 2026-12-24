import * as Location from 'expo-location';
import { Platform } from 'react-native';

import type { DeliveryAreaItem } from '@/types/api/otlobin';

const PLUS_CODE_REGEX = /^[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,5}$/i;
const IGNORED_NAMES = new Set(['unnamed road', 'طريق بدون اسم', 'طريق غير مسمى']);

export interface ParsedGeoAddress {
  shortLabel: string | null;
  street: string | null;
  building: string | null;
  searchCandidates: string[];
}

export function isPlusCode(value: string): boolean {
  const firstToken = value.trim().split(/\s+/)[0] ?? '';
  return PLUS_CODE_REGEX.test(firstToken) || PLUS_CODE_REGEX.test(value.trim());
}

export function sanitizeGeoPart(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (isPlusCode(trimmed)) return null;
  if (IGNORED_NAMES.has(trimmed.toLowerCase())) return null;
  return trimmed;
}

function uniqueStrings(values: (string | null | undefined)[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const val of values) {
    if (!val) continue;
    const trimmed = val.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

export function extractAddressFromPlacemark(
  place: Location.LocationGeocodedAddress
): ParsedGeoAddress {
  const district = sanitizeGeoPart(place.district);
  const subregion = sanitizeGeoPart(place.subregion);
  const city = sanitizeGeoPart(place.city);
  const streetPart = sanitizeGeoPart(place.street);
  const namePart = sanitizeGeoPart(place.name);
  const streetNumber = sanitizeGeoPart(place.streetNumber);

  const areaPart = district ?? subregion ?? city;
  const roadPart = streetPart ?? (namePart && namePart !== streetNumber ? namePart : null);

  const shortParts = uniqueStrings([areaPart, roadPart]);
  const shortLabel = shortParts.length > 0 ? shortParts.join('، ') : null;

  // Prefer district/subregion/city + street/name for the "الحي والشارع" field
  const streetParts = uniqueStrings([
    areaPart,
    roadPart,
    streetPart && namePart && namePart !== streetPart && namePart !== streetNumber
      ? namePart
      : null,
  ]);
  const rawStreet = streetParts.length > 0 ? streetParts.join('، ') : null;
  const street = rawStreet ? rawStreet.slice(0, 255) : null;

  const building = streetNumber ? streetNumber.slice(0, 60) : null;

  const searchCandidates = uniqueStrings([district, subregion, city, namePart]);

  return {
    shortLabel,
    street,
    building,
    searchCandidates,
  };
}

export function normalizeArabicForMatch(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '') // strip Arabic diacritics
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ');
}

export function matchDeliveryAreaId(
  candidates: string[],
  areas: DeliveryAreaItem[]
): number | null {
  if (candidates.length === 0 || areas.length === 0) return null;

  const normalizedCandidates = candidates
    .map(normalizeArabicForMatch)
    .filter((c) => c.length >= 2);
  if (normalizedCandidates.length === 0) return null;

  const normalizedAreas = areas.map((area) => ({
    id: area.id,
    ar: normalizeArabicForMatch(area.nameAr),
    en: normalizeArabicForMatch(area.nameEn),
  }));

  // 1. Exact match first
  for (const candidate of normalizedCandidates) {
    const exact = normalizedAreas.find(
      (a) => (a.ar && a.ar === candidate) || (a.en && a.en === candidate)
    );
    if (exact) return exact.id;
  }

  // 2. Partial contains match
  for (const candidate of normalizedCandidates) {
    const partial = normalizedAreas.find(
      (a) =>
        (a.ar.length >= 2 && (candidate.includes(a.ar) || a.ar.includes(candidate))) ||
        (a.en.length >= 2 && (candidate.includes(a.en) || a.en.includes(candidate)))
    );
    if (partial) return partial.id;
  }

  return null;
}

export async function reverseGeocodeCoordinates(coords: {
  latitude: number;
  longitude: number;
}): Promise<ParsedGeoAddress | null> {
  if (Platform.OS === 'web') return null;

  try {
    const { status } = await Location.getForegroundPermissionsAsync();
    if (status !== 'granted') return null;

    const results = await Location.reverseGeocodeAsync(coords);
    if (results.length === 0) return null;

    return extractAddressFromPlacemark(results[0]);
  } catch {
    return null;
  }
}
