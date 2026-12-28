import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/contexts/auth-context';
import { queryKeys } from '@/hooks/fetch-hooks/query-keys';
import { apiRequest } from '@/services/api/client';
import { useAppStore } from '@/stores/app-store';
import type {
  AddCartItemPayload,
  CartResponse,
  UpdateCartItemPayload,
} from '@/types/api/otlobin';

export function useCart(addressId?: number | null) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.cart(addressId),
    queryFn: () =>
      apiRequest<CartResponse>('/api/v1/cart', {
        query: { addressId: addressId ?? undefined },
      }),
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
          sum + store.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
        0,
      ) ?? 0
    );
  }

  return guestCartItems.reduce((sum, item) => sum + item.quantity, 0);
}

export function useAddCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AddCartItemPayload) =>
      apiRequest<CartResponse>('/api/v1/cart/items', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });
}

export function useUpdateCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ cartItemId, ...payload }: UpdateCartItemPayload & { cartItemId: number }) =>
      apiRequest<CartResponse>(`/api/v1/cart/items/${cartItemId}`, {
        method: 'PATCH',
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });
}

export function useRemoveCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (cartItemId: number) =>
      apiRequest<CartResponse>(`/api/v1/cart/items/${cartItemId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });
}

export function useClearCart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiRequest<CartResponse>('/api/v1/cart', {
        method: 'DELETE',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });
}
