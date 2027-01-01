import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { useAuth } from "@/contexts/auth-context";
import { queryKeys } from "@/hooks/fetch-hooks/query-keys";
import { apiFetchClient, unwrapApiResult } from "@/services/api/client";

export function useNotificationsInfinite() {
  const { isAuthenticated } = useAuth();
  return useInfiniteQuery({
    queryKey: queryKeys.notifications,
    initialPageParam: undefined as number | undefined,
    queryFn: async ({ pageParam }) =>
      unwrapApiResult(
        await apiFetchClient.GET("/api/v1/notifications", {
          params: { query: { cursor: pageParam, limit: 20 } },
        }),
      ),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: isAuthenticated,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (notificationId: number) =>
      unwrapApiResult(
        await apiFetchClient.POST("/api/v1/notifications/{id}/read", {
          params: { path: { id: notificationId } },
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      unwrapApiResult(
        await apiFetchClient.POST("/api/v1/notifications/read-all"),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });
}
