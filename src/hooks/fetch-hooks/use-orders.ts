import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/contexts/auth-context';
import { queryKeys } from '@/hooks/fetch-hooks/query-keys';
import { apiRequest } from '@/services/api/client';
import type {
  CheckoutPayload,
  CheckoutResponse,
  CustomerDisplayStatus,
  ItemDecisionAction,
  OrderDetailResponse,
  OrderIssueResponse,
  OrderIssuesResponse,
  OrderIssueType,
  OrderListResponse,
  OrderResponse,
  OrderTrackingResponse,
  RateOrderPayload,
  RateOrderResponse,
  ReorderResponse,
  SubstitutionDecisionResponse,
} from '@/types/api/otlobin';

export function useOrdersInfinite(status?: CustomerDisplayStatus | null) {
  const { isAuthenticated } = useAuth();
  return useInfiniteQuery({
    queryKey: queryKeys.orders(status),
    initialPageParam: undefined as number | undefined,
    queryFn: ({ pageParam }) =>
      apiRequest<OrderListResponse>('/api/v1/orders', {
        query: {
          cursor: pageParam,
          limit: 20,
          status: status ?? undefined,
        },
      }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: isAuthenticated,
  });
}

export function useOrderDetail(orderId: number) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.orderDetail(orderId),
    queryFn: () => apiRequest<OrderDetailResponse>(`/api/v1/orders/${orderId}`),
    enabled: isAuthenticated && Number.isFinite(orderId) && orderId > 0,
  });
}

export function useOrderTracking(orderId: number) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.orderTracking(orderId),
    queryFn: () => apiRequest<OrderTrackingResponse>(`/api/v1/orders/${orderId}/tracking`),
    enabled: isAuthenticated && Number.isFinite(orderId) && orderId > 0,
    refetchInterval: 15000,
  });
}

export function useCheckout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CheckoutPayload) =>
      apiRequest<CheckoutResponse>('/api/v1/orders/checkout', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me });
    },
  });
}

export function useCancelOrder(orderId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reason?: string) =>
      apiRequest<OrderResponse>(`/api/v1/orders/${orderId}/cancel`, {
        method: 'POST',
        body: reason?.trim() ? { reason: reason.trim() } : {},
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.orderDetail(orderId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.orderTracking(orderId) });
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

export function useCancelOrderStop(orderId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (stopId: number) =>
      apiRequest<OrderResponse>(`/api/v1/orders/${orderId}/stops/${stopId}/cancel`, {
        method: 'POST',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.orderDetail(orderId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.orderTracking(orderId) });
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

export function useConfirmOrderReceipt(orderId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiRequest<OrderResponse>(`/api/v1/orders/${orderId}/confirm-receipt`, {
        method: 'POST',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.orderDetail(orderId) });
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

export function useDecideSubstitution(orderId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ substitutionId, action }: { substitutionId: number; action: ItemDecisionAction }) =>
      apiRequest<SubstitutionDecisionResponse>(
        `/api/v1/orders/${orderId}/substitutions/${substitutionId}`,
        {
          method: 'POST',
          body: { action },
        }
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.orderDetail(orderId) });
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

export function useReorder(orderId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiRequest<ReorderResponse>(`/api/v1/orders/${orderId}/reorder`, {
        method: 'POST',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });
}

export function useRateOrder(orderId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: RateOrderPayload) =>
      apiRequest<RateOrderResponse>(`/api/v1/orders/${orderId}/rate`, {
        method: 'POST',
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.orderDetail(orderId) });
    },
  });
}

export function useOrderIssues(orderId: number) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.orderIssues(orderId),
    queryFn: () => apiRequest<OrderIssuesResponse>(`/api/v1/orders/${orderId}/issues`),
    enabled: isAuthenticated && Number.isFinite(orderId) && orderId > 0,
  });
}

export function useCreateOrderIssue(orderId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      issueType: OrderIssueType;
      description: string;
      orderStopId?: number | null;
      photo?: { uri: string; name: string; type: string } | null;
    }) => {
      const formData = new FormData();
      formData.append('issueType', payload.issueType);
      formData.append('description', payload.description);
      if (payload.orderStopId) {
        formData.append('orderStopId', String(payload.orderStopId));
      }
      if (payload.photo) {
        formData.append('photo', payload.photo as unknown as Blob);
      }
      return apiRequest<OrderIssueResponse>(`/api/v1/orders/${orderId}/issues`, {
        method: 'POST',
        body: formData,
        isFormData: true,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.orderIssues(orderId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.customerIssues });
    },
  });
}
