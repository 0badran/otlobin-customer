import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { OrderStatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { ThemedText } from "@/components/ui/themed-text";
import { APP_STRINGS } from "@/constants/strings";
import { useReorder } from "@/hooks/fetch-hooks/use-orders";
import { useTheme } from "@/hooks/use-theme";
import { showToast } from "@/stores/feedback-store";
import type { CustomerOrderListItem } from "@/types/api";
import { getArabicErrorMessage } from "@/utils/api-errors";
import { formatPricePiasters, formatStoresCount } from "@/utils/formatters";
import { formatOrderListDate } from "@/utils/order-list";

interface ProfilePreviousOrdersSectionProps {
  orders: CustomerOrderListItem[];
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
}

export function ProfilePreviousOrdersSection({
  orders,
  isLoading,
  error,
  onRetry,
}: ProfilePreviousOrdersSectionProps) {
  const { push } = useRouter();
  const { colors, radius, spacing } = useTheme();
  const { mutateAsync: reorder } = useReorder();
  const [reorderingOrderId, setReorderingOrderId] = useState<number | null>(
    null,
  );

  const visibleOrders = orders.slice(0, 2);

  const handleReorder = async (orderId: number) => {
    setReorderingOrderId(orderId);
    try {
      await reorder(orderId);
      showToast({
        message: APP_STRINGS.profile.reorderSuccess,
        tone: "success",
      });
      push("/view-cart");
    } catch (err) {
      showToast({ message: getArabicErrorMessage(err), tone: "danger" });
    } finally {
      setReorderingOrderId(null);
    }
  };

  return (
    <View style={{ gap: spacing.md }}>
      <View style={styles.rowBetween}>
        <ThemedText variant="h2">
          {APP_STRINGS.profile.previousOrdersTitle}
        </ThemedText>
        <Pressable
          onPress={() => push("/orders")}
          hitSlop={8}
          accessibilityRole="button"
        >
          <ThemedText variant="label" style={{ color: colors.brand.primary }}>
            {APP_STRINGS.common.seeAll}
          </ThemedText>
        </Pressable>
      </View>

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={getArabicErrorMessage(error)} onRetry={onRetry} />
      ) : visibleOrders.length === 0 ? (
        <Card subtle>
          <ThemedText variant="caption" color="muted">
            {APP_STRINGS.profile.previousOrdersEmpty}
          </ThemedText>
        </Card>
      ) : (
        <View style={{ gap: spacing.sm }}>
          {visibleOrders.map((order) => {
            const title =
              order.storeNames.length > 0
                ? order.storeNames.join(" + ")
                : formatStoresCount(order.stopsCount);
            const isReordering = reorderingOrderId === order.id;

            return (
              <Pressable
                key={order.id}
                onPress={() => push(`/orders/${order.id}`)}
              >
                <Card elevated style={[styles.rowBetween, { gap: spacing.md }]}>
                  <View style={[styles.flex, { gap: spacing.xs }]}>
                    <View style={[styles.titleRow, { gap: spacing.sm }]}>
                      <ThemedText variant="subtitle" numberOfLines={1}>
                        {title}
                      </ThemedText>
                      <OrderStatusBadge status={order.displayStatus} />
                    </View>
                    <ThemedText variant="small" color="muted">
                      {`${formatOrderListDate(order.createdAt)} • ${formatPricePiasters(order.totalCustomerDuePiasters)}`}
                    </ThemedText>
                  </View>

                  <Pressable
                    disabled={isReordering}
                    onPress={(e) => {
                      e.stopPropagation();
                      void handleReorder(order.id);
                    }}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.reorderPill,
                      {
                        backgroundColor: colors.brand.primarySoft,
                        borderRadius: radius.full,
                        paddingHorizontal: spacing.md,
                        paddingVertical: spacing.sm,
                        opacity: pressed || isReordering ? 0.7 : 1,
                      },
                    ]}
                  >
                    {isReordering ? (
                      <ActivityIndicator
                        size="small"
                        color={colors.brand.primary}
                      />
                    ) : (
                      <ThemedText
                        variant="small"
                        style={{ color: colors.brand.primary }}
                      >
                        {APP_STRINGS.orders.reorder}
                      </ThemedText>
                    )}
                  </Pressable>
                </Card>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },
  reorderPill: {
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
    minWidth: 84,
  },
});
