import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/contexts/auth-context";
import { queryKeys } from "@/hooks/fetch-hooks/query-keys";
import { apiFetchClient, unwrapApiResult } from "@/services/api/client";
import { useAppStore } from "@/stores/app-store";
import type { AddCartItemPayload, UpdateCartItemPayload } from "@/types/api";

export function useCart(addressId?: number | null) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.cart(addressId),
    queryFn: async () =>
      unwrapApiResult(
        await apiFetchClient.GET("/api/v1/cart", {
          params: { query: { addressId: addressId ?? undefined } },
        }),
      ),
    enabled: isAuthenticated,
  });
}

export function useCartItemsCount(): number {
  const { isAuthenticated, selectedAddressId } = useAuth();
  const guestCartItems = useAppStore((s) => s.guestCartItems);
  const { data: cartData } = useCart(selectedAddressId);

  if (isAuthenticated) {
    return (
      cartData?.cart.stores.reduce(
        (sum, store) =>
          sum +
          store.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
        0,
      ) ?? 0
    );
  }

  return guestCartItems.reduce((sum, item) => sum + item.quantity, 0);
}

export function useAddCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: AddCartItemPayload) =>
      unwrapApiResult(
        await apiFetchClient.POST("/api/v1/cart/items", {
          body: payload,
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useUpdateCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      cartItemId,
      ...payload
    }: UpdateCartItemPayload & { cartItemId: number }) =>
      unwrapApiResult(
        await apiFetchClient.PATCH("/api/v1/cart/items/{itemId}", {
          params: { path: { itemId: cartItemId } },
          body: payload,
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useRemoveCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (cartItemId: number) =>
      unwrapApiResult(
        await apiFetchClient.DELETE("/api/v1/cart/items/{itemId}", {
          params: { path: { itemId: cartItemId } },
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useClearCart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      unwrapApiResult(await apiFetchClient.DELETE("/api/v1/cart")),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}
