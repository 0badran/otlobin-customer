import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { useAuth } from "@/contexts/auth-context";
import { queryKeys } from "@/hooks/fetch-hooks/query-keys";
import {
  apiFetchClient,
  apiRequest,
  unwrapApiResult,
} from "@/services/api/client";
import type {
  CheckoutPayload,
  CustomerOrderFilter,
  OrderIssueResponse,
  OrderIssueType,
  RateOrderPayload,
} from "@/types/api";

export function useOrdersInfinite(status?: CustomerOrderFilter | null) {
  const { isAuthenticated } = useAuth();
  return useInfiniteQuery({
    queryKey: queryKeys.orders(status),
    initialPageParam: undefined as number | undefined,
    queryFn: async ({ pageParam }) =>
      unwrapApiResult(
        await apiFetchClient.GET("/api/v1/orders", {
          params: {
            query: {
              cursor: pageParam,
              limit: 30,
              status: status ?? undefined,
            },
          },
        }),
      ),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: isAuthenticated,
  });
}

export function useOrderDetail(orderId: number) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.orderDetail(orderId),
    queryFn: async () =>
      unwrapApiResult(
        await apiFetchClient.GET("/api/v1/orders/{id}", {
          params: { path: { id: orderId } },
        }),
      ),
    enabled: isAuthenticated && Number.isFinite(orderId) && orderId > 0,
  });
}

export function useOrderTracking(orderId: number) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.orderTracking(orderId),
    queryFn: async () =>
      unwrapApiResult(
        await apiFetchClient.GET("/api/v1/orders/{id}/tracking", {
          params: { path: { id: orderId } },
        }),
      ),
    enabled: isAuthenticated && Number.isFinite(orderId) && orderId > 0,
    staleTime: 0,
    refetchOnMount: "always",
  });
}

export function useCheckout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CheckoutPayload) =>
      unwrapApiResult(
        await apiFetchClient.POST("/api/v1/orders/checkout", {
          body: payload,
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me });
    },
  });
}

export function useCancelOrder(orderId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (reason?: string) =>
      unwrapApiResult(
        await apiFetchClient.POST("/api/v1/orders/{id}/cancel", {
          params: { path: { id: orderId } },
          body: reason?.trim() ? { reason: reason.trim() } : {},
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.orderDetail(orderId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.orderTracking(orderId),
      });
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

export function useConfirmOrderReceipt(orderId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      unwrapApiResult(
        await apiFetchClient.POST("/api/v1/orders/{id}/confirm-receipt", {
          params: { path: { id: orderId } },
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.orderDetail(orderId),
      });
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

export function useReorder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (orderId: number) =>
      unwrapApiResult(
        await apiFetchClient.POST("/api/v1/orders/{id}/reorder", {
          params: { path: { id: orderId } },
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useRateOrder(orderId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: RateOrderPayload) =>
      unwrapApiResult(
        await apiFetchClient.POST("/api/v1/orders/{id}/rate", {
          params: { path: { id: orderId } },
          body: payload,
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.orderDetail(orderId),
      });
    },
  });
}

export function useOrderIssues(orderId: number) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.orderIssues(orderId),
    queryFn: async () =>
      unwrapApiResult(
        await apiFetchClient.GET("/api/v1/orders/{id}/issues", {
          params: { path: { id: orderId } },
        }),
      ),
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
      formData.append("issueType", payload.issueType);
      formData.append("description", payload.description);
      if (payload.orderStopId) {
        formData.append("orderStopId", String(payload.orderStopId));
      }
      if (payload.photo) {
        formData.append("photo", payload.photo as unknown as Blob);
      }
      return apiRequest<OrderIssueResponse>(
        `/api/v1/orders/${orderId}/issues`,
        {
          method: "POST",
          body: formData,
          isFormData: true,
        },
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.orderIssues(orderId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.customerIssues,
      });
    },
  });
}
