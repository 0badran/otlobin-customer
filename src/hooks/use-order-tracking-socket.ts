import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { io, type Socket } from "socket.io-client";

import { APP_STRINGS } from "@/constants/strings";
import { useAuth } from "@/contexts/auth-context";
import { queryKeys } from "@/hooks/fetch-hooks/query-keys";
import { API_BASE_URL } from "@/services/api/client";
import { showToast } from "@/stores/feedback-store";
import type {
  DriverLocationUpdatedEvent,
  OrderItemDecisionResolvedEvent,
  OrderTrackingResponse,
} from "@/types/api";
import { tokenStorage } from "@/utils/token-storage";

const ENDED_SOCKET_EVENTS = [
  "order:delivered",
  "order:delivery_failed",
  "order:cancelled",
] as const;

export function useOrderTrackingSocket(orderId: number, enabled: boolean) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (
      !isAuthenticated ||
      !enabled ||
      !Number.isFinite(orderId) ||
      orderId <= 0
    ) {
      return;
    }

    let cancelled = false;
    let hasConnectedOnce = false;
    let socket: Socket | null = null;

    const connect = async () => {
      const { accessToken } = await tokenStorage.getTokens();
      if (cancelled || !accessToken) {
        return;
      }

      socket = io(API_BASE_URL, {
        auth: { token: accessToken },
        transports: ["websocket", "polling"],
        reconnection: true,
        reconnectionAttempts: 10,
      });

      socket.on("connect", () => {
        socket?.emit("order:subscribe", orderId);
        if (hasConnectedOnce) {
          void queryClient.invalidateQueries({
            queryKey: queryKeys.orderTracking(orderId),
          });
          void queryClient.invalidateQueries({
            queryKey: queryKeys.orderDetail(orderId),
          });
        }
        hasConnectedOnce = true;
      });

      socket.on(
        "driver:location_updated",
        (event: DriverLocationUpdatedEvent) => {
          if (!event || event.parentOrderId !== orderId) {
            return;
          }

          queryClient.setQueryData<OrderTrackingResponse>(
            queryKeys.orderTracking(orderId),
            (prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                driver: prev.driver
                  ? {
                      ...prev.driver,
                      lastPosition: {
                        lat: event.lat,
                        lng: event.lng,
                        updatedAt: event.updatedAt,
                      },
                    }
                  : null,
                trackingMetrics: {
                  distanceMode: event.distanceMode,
                  distanceMeters: event.distanceMeters,
                  distanceRangeMeters: null,
                  etaRangeMinutes: event.etaRangeMinutes,
                },
              };
            },
          );
        },
      );

      socket.on(
        "order:item_decision_resolved",
        (event: OrderItemDecisionResolvedEvent) => {
          if (!event || event.parentOrderId !== orderId) {
            return;
          }

          void queryClient.invalidateQueries({
            queryKey: queryKeys.orderDetail(orderId),
          });
          void queryClient.invalidateQueries({ queryKey: ["orders"] });

          const prefix =
            event.outcome === "substituted"
              ? APP_STRINGS.orders.itemSubstitutedToast
              : APP_STRINGS.orders.itemRefundedToast;
          showToast({
            message: `${prefix} ${event.itemName}`,
            tone: "info",
          });
        },
      );

      const handleOrderEnded = () => {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.orderTracking(orderId),
        });
        void queryClient.invalidateQueries({
          queryKey: queryKeys.orderDetail(orderId),
        });
        void queryClient.invalidateQueries({ queryKey: ["orders"] });
      };

      for (const eventName of ENDED_SOCKET_EVENTS) {
        socket.on(eventName, handleOrderEnded);
      }
    };

    void connect();

    return () => {
      cancelled = true;
      if (socket) {
        socket.removeAllListeners();
        socket.disconnect();
        socket = null;
      }
    };
  }, [enabled, isAuthenticated, orderId, queryClient]);
}
