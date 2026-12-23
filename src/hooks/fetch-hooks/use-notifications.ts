import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/contexts/auth-context';
import { queryKeys } from '@/hooks/fetch-hooks/query-keys';
import { apiRequest } from '@/services/api/client';
import type {
  MarkAllReadResponse,
  NotificationListResponse,
  NotificationResponse,
} from '@/types/api/otlobin';

export function useNotificationsInfinite() {
  const { isAuthenticated } = useAuth();
  return useInfiniteQuery({
    queryKey: queryKeys.notifications,
    initialPageParam: undefined as number | undefined,
    queryFn: ({ pageParam }) =>
      apiRequest<NotificationListResponse>('/api/v1/notifications', {
        query: { cursor: pageParam, limit: 20 },
      }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: isAuthenticated,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (notificationId: number) =>
      apiRequest<NotificationResponse>(`/api/v1/notifications/${notificationId}/read`, {
        method: 'POST',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiRequest<MarkAllReadResponse>('/api/v1/notifications/read-all', {
        method: 'POST',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });
}
