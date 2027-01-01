import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/hooks/fetch-hooks/query-keys";
import { apiFetchClient, unwrapApiResult } from "@/services/api/client";

export function useReverseGeocode() {
  return useMutation({
    mutationFn: async (coords: { lat: number; lng: number }) =>
      unwrapApiResult(
        await apiFetchClient.GET("/api/v1/geo/reverse", {
          params: { query: { lat: coords.lat, lng: coords.lng } },
        }),
      ),
  });
}

export function useCheckServiceArea(
  coords: { lat: number; lng: number } | null,
) {
  return useQuery({
    queryKey: queryKeys.geoCheck(coords),
    queryFn: async () =>
      unwrapApiResult(
        await apiFetchClient.GET("/api/v1/geo/check", {
          params: {
            query: {
              lat: coords!.lat,
              lng: coords!.lng,
            },
          },
        }),
      ),
    enabled:
      coords !== null &&
      Number.isFinite(coords.lat) &&
      Number.isFinite(coords.lng),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCheckServiceAreaMutation() {
  return useMutation({
    mutationFn: async (coords: { lat: number; lng: number }) =>
      unwrapApiResult(
        await apiFetchClient.GET("/api/v1/geo/check", {
          params: { query: { lat: coords.lat, lng: coords.lng } },
        }),
      ),
  });
}

export function useAppSettings(coords?: { lat?: number; lng?: number }) {
  return useQuery({
    queryKey: queryKeys.appSettings(coords),
    queryFn: async () =>
      unwrapApiResult(
        await apiFetchClient.GET("/api/v1/app-settings", {
          params: {
            query: {
              lat: coords?.lat,
              lng: coords?.lng,
            },
          },
        }),
      ),
    staleTime: 5 * 60 * 1000,
  });
}

export function useDeliveryAreas(enabled = true) {
  return useQuery({
    queryKey: queryKeys.deliveryAreas,
    queryFn: async () =>
      unwrapApiResult(
        await apiFetchClient.GET("/api/v1/customer/delivery-areas"),
      ),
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
    queryFn: async () =>
      unwrapApiResult(
        await apiFetchClient.GET("/api/v1/customer/home", {
          params: {
            query: {
              lat: params?.lat,
              lng: params?.lng,
              storesLimit: params?.storesLimit,
              featuredLimit: params?.featuredLimit,
            },
          },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: async () =>
      unwrapApiResult(await apiFetchClient.GET("/api/v1/customer/categories")),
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
    queryFn: async () =>
      unwrapApiResult(
        await apiFetchClient.GET("/api/v1/customer/stores", {
          params: {
            query: {
              categoryId: params?.categoryId ?? undefined,
              search: params?.search?.trim() || undefined,
              openOnly: params?.openOnly ? "true" : undefined,
              lat: params?.lat,
              lng: params?.lng,
            },
          },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useStoreDetail(
  storeId: number,
  coords?: { lat?: number; lng?: number },
) {
  return useQuery({
    queryKey: queryKeys.storeDetail(storeId, coords),
    queryFn: async () =>
      unwrapApiResult(
        await apiFetchClient.GET("/api/v1/customer/stores/{id}", {
          params: {
            path: { id: storeId },
            query: {
              lat: coords?.lat,
              lng: coords?.lng,
            },
          },
        }),
      ),
    enabled: Number.isFinite(storeId) && storeId > 0,
    placeholderData: keepPreviousData,
  });
}

export function useStoreProducts(
  storeId: number,
  params?: {
    subCategoryId?: number | null;
    search?: string;
    lat?: number;
    lng?: number;
  },
) {
  return useQuery({
    queryKey: queryKeys.storeProducts(storeId, params),
    queryFn: async () =>
      unwrapApiResult(
        await apiFetchClient.GET("/api/v1/customer/stores/{id}/products", {
          params: {
            path: { id: storeId },
            query: {
              subCategoryId: params?.subCategoryId ?? undefined,
              search: params?.search?.trim() || undefined,
              lat: params?.lat,
              lng: params?.lng,
            },
          },
        }),
      ),
    enabled: Number.isFinite(storeId) && storeId > 0,
    placeholderData: keepPreviousData,
  });
}

export function useProductSearch(q: string, categoryId?: number | null) {
  const trimmed = q.trim();
  return useQuery({
    queryKey: queryKeys.productSearch({ q: trimmed, categoryId }),
    queryFn: async () =>
      unwrapApiResult(
        await apiFetchClient.GET("/api/v1/customer/products/search", {
          params: {
            query: {
              q: trimmed,
              categoryId: categoryId ?? undefined,
            },
          },
        }),
      ),
    enabled: trimmed.length >= 1,
  });
}

export function useProductDetail(productId: number) {
  return useQuery({
    queryKey: queryKeys.productDetail(productId),
    queryFn: async () =>
      unwrapApiResult(
        await apiFetchClient.GET("/api/v1/customer/products/{id}", {
          params: {
            path: { id: productId },
          },
        }),
      ),
    enabled: Number.isFinite(productId) && productId > 0,
  });
}
