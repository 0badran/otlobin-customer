import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/hooks/fetch-hooks/query-keys';
import { apiRequest } from '@/services/api/client';
import type {
  AppSettingsResponse,
  CategoriesResponse,
  DeliveryAreasResponse,
  HomeFeedResponse,
  LocationCheckResponse,
  ProductDetailResponse,
  ProductSearchResponse,
  ReverseGeocodeResponse,
  StoreDetailResponse,
  StoreListResponse,
  StoreProductsResponse,
} from '@/types/api/otlobin';

export function useReverseGeocode() {
  return useMutation({
    mutationFn: (coords: { lat: number; lng: number }) =>
      apiRequest<ReverseGeocodeResponse>('/api/v1/geo/reverse', {
        auth: false,
        query: { lat: coords.lat, lng: coords.lng },
      }),
  });
}

export function useCheckServiceArea(coords: { lat: number; lng: number } | null) {
  return useQuery({
    queryKey: queryKeys.geoCheck(coords),
    queryFn: () =>
      apiRequest<LocationCheckResponse>('/api/v1/geo/check', {
        auth: false,
        query: {
          lat: coords!.lat,
          lng: coords!.lng,
        },
      }),
    enabled:
      coords !== null &&
      Number.isFinite(coords.lat) &&
      Number.isFinite(coords.lng),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCheckServiceAreaMutation() {
  return useMutation({
    mutationFn: (coords: { lat: number; lng: number }) =>
      apiRequest<LocationCheckResponse>('/api/v1/geo/check', {
        auth: false,
        query: { lat: coords.lat, lng: coords.lng },
      }),
  });
}

export function useAppSettings(coords?: { lat?: number; lng?: number }) {
  return useQuery({
    queryKey: queryKeys.appSettings(coords),
    queryFn: () =>
      apiRequest<AppSettingsResponse>('/api/v1/customer/app-settings', {
        auth: false,
        query: {
          lat: coords?.lat,
          lng: coords?.lng,
        },
      }),
    staleTime: 5 * 60 * 1000,
  });
}

export function useDeliveryAreas(enabled = true) {
  return useQuery({
    queryKey: queryKeys.deliveryAreas,
    queryFn: () =>
      apiRequest<DeliveryAreasResponse>('/api/v1/customer/delivery-areas', { auth: false }),
    staleTime: 5 * 60 * 1000,
    enabled,
  });
}

export function useHomeFeed(params?: {
  lat?: number;
  lng?: number;
  storesLimit?: number;
  featuredLimit?: number;
}) {
  return useQuery({
    queryKey: queryKeys.home(params),
    queryFn: () =>
      apiRequest<HomeFeedResponse>('/api/v1/customer/home', {
        auth: false,
        query: {
          lat: params?.lat,
          lng: params?.lng,
          storesLimit: params?.storesLimit,
          featuredLimit: params?.featuredLimit,
        },
      }),
    placeholderData: keepPreviousData,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: () =>
      apiRequest<CategoriesResponse>('/api/v1/customer/categories', { auth: false }),
    staleTime: 5 * 60 * 1000,
  });
}

export function useStores(params?: {
  categoryId?: number | null;
  search?: string;
  openOnly?: boolean;
  lat?: number;
  lng?: number;
}) {
  return useQuery({
    queryKey: queryKeys.stores(params),
    queryFn: () =>
      apiRequest<StoreListResponse>('/api/v1/customer/stores', {
        auth: false,
        query: {
          categoryId: params?.categoryId ?? undefined,
          search: params?.search?.trim() || undefined,
          openOnly: params?.openOnly ? 'true' : undefined,
          lat: params?.lat,
          lng: params?.lng,
        },
      }),
    placeholderData: keepPreviousData,
  });
}

export function useStoreDetail(storeId: number, coords?: { lat?: number; lng?: number }) {
  return useQuery({
    queryKey: queryKeys.storeDetail(storeId, coords),
    queryFn: () =>
      apiRequest<StoreDetailResponse>(`/api/v1/customer/stores/${storeId}`, {
        auth: false,
        query: {
          lat: coords?.lat,
          lng: coords?.lng,
        },
      }),
    enabled: Number.isFinite(storeId) && storeId > 0,
    placeholderData: keepPreviousData,
  });
}

export function useStoreProducts(
  storeId: number,
  params?: { subCategoryId?: number | null; search?: string; lat?: number; lng?: number }
) {
  return useQuery({
    queryKey: queryKeys.storeProducts(storeId, params),
    queryFn: () =>
      apiRequest<StoreProductsResponse>(`/api/v1/customer/stores/${storeId}/products`, {
        auth: false,
        query: {
          subCategoryId: params?.subCategoryId ?? undefined,
          search: params?.search?.trim() || undefined,
          lat: params?.lat,
          lng: params?.lng,
        },
      }),
    enabled: Number.isFinite(storeId) && storeId > 0,
    placeholderData: keepPreviousData,
  });
}

export function useProductSearch(q: string, categoryId?: number | null) {
  const trimmed = q.trim();
  return useQuery({
    queryKey: queryKeys.productSearch({ q: trimmed, categoryId }),
    queryFn: () =>
      apiRequest<ProductSearchResponse>('/api/v1/customer/products/search', {
        auth: false,
        query: {
          q: trimmed,
          categoryId: categoryId ?? undefined,
        },
      }),
    enabled: trimmed.length >= 1,
  });
}

export function useProductDetail(productId: number) {
  return useQuery({
    queryKey: queryKeys.productDetail(productId),
    queryFn: () =>
      apiRequest<ProductDetailResponse>(`/api/v1/customer/products/${productId}`, {
        auth: false,
      }),
    enabled: Number.isFinite(productId) && productId > 0,
  });
}
