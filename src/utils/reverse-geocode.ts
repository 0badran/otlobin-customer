import * as Location from "expo-location";
import { Platform } from "react-native";

import type {
  DeliveryAreaItem,
  DeliveryAreaMatchType,
  ReverseGeocodeResponse,
} from "@/types/api";
import { formatDeliveryAreaLabel } from "@/utils/formatters";

const PLUS_CODE_REGEX =
  /^[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,5}$/i;
const POSTAL_CODE_REGEX = /^\d{4,6}$/;
const IGNORED_NAMES = new Set([
  "unnamed road",
  "طريق بدون اسم",
  "طريق غير مسمى",
]);
const IGNORED_COUNTRY_NAMES = new Set(["مصر", "egypt"]);

export interface ParsedGeoAddress {
  shortLabel: string | null;
  street: string | null;
  building: string | null;
  searchCandidates: string[];
}

export function isPlusCode(value: string): boolean {
  const firstToken = value.trim().split(/\s+/)[0] ?? "";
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
  place: Location.LocationGeocodedAddress,
): ParsedGeoAddress {
  const district = sanitizeGeoPart(place.district);
  const subregion = sanitizeGeoPart(place.subregion);
  const city = sanitizeGeoPart(place.city);
  const streetPart = sanitizeGeoPart(place.street);
  const namePart = sanitizeGeoPart(place.name);
  const streetNumber = sanitizeGeoPart(place.streetNumber);

  const areaPart = district ?? subregion ?? city;
  const roadPart =
    streetPart ?? (namePart && namePart !== streetNumber ? namePart : null);

  const shortParts = uniqueStrings([areaPart, roadPart]);
  const shortLabel = shortParts.length > 0 ? shortParts.join("، ") : null;

  // Prefer district/subregion/city + street/name for the "الحي والشارع" field
  const streetParts = uniqueStrings([
    areaPart,
    roadPart,
    streetPart &&
    namePart &&
    namePart !== streetPart &&
    namePart !== streetNumber
      ? namePart
      : null,
  ]);
  const rawStreet = streetParts.length > 0 ? streetParts.join("، ") : null;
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
    .replace(/[\u064B-\u065F\u0670]/g, "") // strip Arabic diacritics
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ");
}

const AREA_PREFIX_REGEX = /^(?:مدينه|قريه)\s+/;

/**
 * Alternate Arabic/English spellings returned by Google Maps / OSM geocoders
 * for matching against the backend's unified Arabic area names.
 */
const AREA_ALIASES = new Map<string, string[]>([
  ["نبروه", ["nabroh", "nabaroh", "nabaruh", "nabaro", "nabaruh city"]],
  [
    "كفر الجنينه البحري",
    [
      "kafr el genena el bahari",
      "kafr al genena",
      "kafr el genina",
      "kafr el ginenah",
      "kafr al-junaynah al-bahri",
      "كفر الجنينه",
    ],
  ],
  ["درين", ["dirin", "drin", "direen", "derin"]],
  [
    "العزبه الحمراء",
    [
      "el ezba el hamra",
      "al ezba al hamra",
      "ezbet el hamra",
      "al-izbah al-hamra",
      "العزبه الحمرا",
      "عزبه الحمراء",
    ],
  ],
  [
    "الطيبه",
    [
      "el tayba",
      "al tayba",
      "el tiba",
      "tayba",
      "taiba",
      "tiba",
      "teba",
      "taybah",
      "طيبه",
    ],
  ],
  [
    "الدروتين",
    [
      "el darotin",
      "el daroteen",
      "al darutin",
      "darotin",
      "daroteen",
      "دروتين",
    ],
  ],
  ["نشا", ["nasha", "nesha", "nisha", "nashaa"]],
  [
    "كفر الحصه",
    [
      "kafr el hessa",
      "kafr el hesa",
      "kafr al hissah",
      "kafr el hissa",
      "kafr el hisa",
    ],
  ],
  ["كفر بهوت", ["kafr bahout", "kafr bahut", "kafr bahoot", "kafr bahuot"]],
  ["طبنوها", ["tabnoha", "tabnuha", "tibnoha", "tabnohaa", "طبنوهه"]],
  ["تيره", ["tira", "tirah", "teira", "tera"]],
  [
    "كفر الابحر",
    ["kafr el abhar", "kafr al abhar", "kafr alabhar", "kafr elabhar"],
  ],
  ["طنيخ", ["tanikh", "taneekh", "tanekh", "طنيخا"]],
  ["ابستو", ["abastou", "abasto", "abastu", "ebesto", "ibistu", "بستو"]],
  ["بهوت", ["bahout", "bahut", "bahoot", "bahuot"]],
  ["ميت عباد", ["mit abad", "meet abad", "mit abbad", "meet abbad"]],
  ["بانوب", ["banoub", "banub", "banoob", "banob"]],
  [
    "كفر الدكروري",
    [
      "kafr el dakrouri",
      "kafr el dakrori",
      "kafr al dakruri",
      "kafr el dakroury",
    ],
  ],
  ["افنيش", ["afnish", "afneesh", "efnish", "afnysh", "فنيش"]],
  [
    "الخازندار",
    [
      "el khazindar",
      "al khazindar",
      "el khazendar",
      "khazindar",
      "khazendar",
      "خازندار",
    ],
  ],
  ["سرسق", ["sersaq", "serso", "sirsu", "sirsq", "sirsok", "sersoq", "سرسو"]],
]);

export function matchDeliveryAreaId(
  candidates: string[],
  areas: DeliveryAreaItem[],
): number | null {
  if (candidates.length === 0 || areas.length === 0) return null;

  const normalizedCandidates = candidates
    .map(normalizeArabicForMatch)
    .filter((c) => c.length >= 2);
  if (normalizedCandidates.length === 0) return null;

  const normalizedAreas = areas.map((area) => {
    const normalizedName = normalizeArabicForMatch(area.name);
    const bareName = normalizedName.replace(AREA_PREFIX_REGEX, "");
    const aliases =
      AREA_ALIASES.get(normalizedName) ?? AREA_ALIASES.get(bareName) ?? [];
    const matchTerms = uniqueStrings([
      normalizedName,
      ...aliases.map(normalizeArabicForMatch),
    ]);
    return {
      id: area.id,
      matchTerms,
    };
  });

  // 1. Exact match first
  for (const candidate of normalizedCandidates) {
    const exact = normalizedAreas.find((a) =>
      a.matchTerms.some((term) => term === candidate),
    );
    if (exact) return exact.id;
  }

  // 2. Partial contains match
  for (const candidate of normalizedCandidates) {
    const partial = normalizedAreas.find((a) =>
      a.matchTerms.some(
        (term) =>
          term.length >= 2 &&
          (candidate.includes(term) || term.includes(candidate)),
      ),
    );
    if (partial) return partial.id;
  }

  return null;
}

function uniqueNormalizedStrings(
  values: (string | null | undefined)[],
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const val of values) {
    if (!val) continue;
    const trimmed = val.trim();
    if (!trimmed) continue;
    const key = normalizeArabicForMatch(trimmed);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

/**
 * Splits a comma-separated street string, deduplicates parts using Arabic normalization
 * (so "مدينة" and "مدينه" match), and strips any part matching `areaName`.
 */
export function dedupeAddressStreet(
  areaName: string | null | undefined,
  street: string | null | undefined,
): string {
  if (!street) return "";
  const normalizedArea = areaName ? normalizeArabicForMatch(areaName) : "";
  const parts = street
    .split(/[،,]/)
    .map((part) => part.trim())
    .filter((part) => {
      if (!part) return false;
      if (normalizedArea && normalizeArabicForMatch(part) === normalizedArea) {
        return false;
      }
      return true;
    });
  return uniqueNormalizedStrings(parts).join("، ");
}

/**
 * Formats an address line combining the calculated delivery area label and street
 * without repeating the area name if it already appears in `street`.
 */
export function formatAddressLine(params: {
  areaName?: string | null;
  areaMatchType?: DeliveryAreaMatchType | null;
  street?: string | null;
  separator?: string;
}): string {
  const { areaName, areaMatchType, street, separator = " — " } = params;
  const areaLabel = formatDeliveryAreaLabel(areaName, areaMatchType);
  const cleanStreet = dedupeAddressStreet(areaName, street);
  if (areaLabel && cleanStreet) {
    return `${areaLabel}${separator}${cleanStreet}`;
  }
  return areaLabel || cleanStreet;
}

export function extractAddressFromGeoReverse(
  res: ReverseGeocodeResponse | null | undefined,
): ParsedGeoAddress | null {
  if (!res || !res.resolved) return null;

  const city = sanitizeGeoPart(res.city);
  const rawParts = (res.addressText ?? "")
    .split(/[،,]/)
    .map((part) => sanitizeGeoPart(part))
    .filter((part): part is string => {
      if (!part) return false;
      if (POSTAL_CODE_REGEX.test(part)) return false;
      if (IGNORED_COUNTRY_NAMES.has(part.toLowerCase())) return false;
      return true;
    });

  const cleanParts = uniqueNormalizedStrings(rawParts);
  const directAreaNorm =
    res.deliveryArea?.matchType === "direct"
      ? normalizeArabicForMatch(res.deliveryArea.name)
      : "";
  const streetParts = directAreaNorm
    ? cleanParts.filter(
        (part) => normalizeArabicForMatch(part) !== directAreaNorm,
      )
    : cleanParts;
  const effectiveStreetParts =
    streetParts.length > 0 ? streetParts : cleanParts;

  const shortParts = uniqueNormalizedStrings([
    cleanParts[0],
    cleanParts[1] ?? city,
  ]);
  const shortLabel = shortParts.length > 0 ? shortParts.join("، ") : city;

  const streetRaw =
    effectiveStreetParts.length > 0
      ? effectiveStreetParts.slice(0, 3).join("، ")
      : (city ?? sanitizeGeoPart(res.addressText));
  const street = streetRaw ? streetRaw.slice(0, 255) : null;

  const searchCandidates = uniqueNormalizedStrings([city, ...cleanParts]);

  if (!shortLabel && !street && searchCandidates.length === 0) {
    return null;
  }

  return {
    shortLabel,
    street,
    building: null,
    searchCandidates,
  };
}

export async function reverseGeocodeCoordinates(coords: {
  latitude: number;
  longitude: number;
}): Promise<ParsedGeoAddress | null> {
  if (Platform.OS === "web") return null;

  try {
    const { status } = await Location.getForegroundPermissionsAsync();
    if (status !== "granted") return null;

    const results = await Location.reverseGeocodeAsync(coords);
    if (results.length === 0) return null;

    return extractAddressFromPlacemark(results[0]);
  } catch {
    return null;
  }
}
