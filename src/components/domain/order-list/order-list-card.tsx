import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { OrderStatusBadge } from "@/components/ui/badge";
import { ThemedText } from "@/components/ui/themed-text";
import { APP_STRINGS } from "@/constants/strings";
import { useTheme } from "@/hooks/use-theme";
import type { CustomerOrderListItem } from "@/types/api";
import { formatPricePiasters } from "@/utils/formatters";
import {
  formatOrderListDate,
  formatOrderSummaryLine,
  getOrderListCardStyle,
} from "@/utils/order-list";
import { isEndedCustomerOrderStatus } from "@/utils/order-tracking";

interface OrderListCardProps {
  order: CustomerOrderListItem;
  isReordering: boolean;
  isReorderDisabled: boolean;
  onPressDetails: () => void;
  onPressTrack: () => void;
  onPressReorder: () => void;
  onPressCancelReason: () => void;
}

export function OrderListCard({
  order,
  isReordering,
  isReorderDisabled,
  onPressDetails,
  onPressTrack,
  onPressReorder,
  onPressCancelReason,
}: OrderListCardProps) {
  const { colors, radius, spacing } = useTheme();
  const visuals = getOrderListCardStyle(order.displayStatus, colors);
  const isEnded = isEndedCustomerOrderStatus(order.displayStatus);
  const hasCancelReason =
    order.displayStatus === "cancelled" && Boolean(order.cancelReason?.trim());

  return (
    <Pressable
      onPress={onPressDetails}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: visuals.bg,
          borderColor: visuals.borderColor,
          borderRadius: radius.lg,
          padding: spacing.md,
          gap: spacing.sm,
          opacity: pressed ? 0.92 : 1,
        },
      ]}
    >
      {/* Row 1: Order number + date | Status badge */}
      <View style={[styles.rowBetween, { gap: spacing.sm }]}>
        <View style={[styles.metaRow, { gap: spacing.xs, flex: 1 }]}>
          <ThemedText
            variant="mono"
            style={{ color: visuals.orderNumberColor }}
            numberOfLines={1}
          >
            {`#${order.orderNumber}`}
          </ThemedText>
          <ThemedText variant="small" color="muted">
            {`• ${formatOrderListDate(order.createdAt)}`}
          </ThemedText>
        </View>
        <OrderStatusBadge status={order.displayStatus} />
      </View>

      {/* Row 2: Store names + items count */}
      <ThemedText variant="caption" color="secondary" numberOfLines={2}>
        {formatOrderSummaryLine(order)}
      </ThemedText>

      {/* Row 3: Price (+ COD hint for active) | Quick action pills */}
      <View style={[styles.rowBetween, { gap: spacing.sm }]}>
        <View style={[styles.priceRow, { gap: spacing.xs }]}>
          <ThemedText variant="price">
            {formatPricePiasters(order.totalCustomerDuePiasters)}
          </ThemedText>
          {!isEnded ? (
            <ThemedText variant="small" color="muted">
              {APP_STRINGS.orders.codShortHint}
            </ThemedText>
          ) : null}
        </View>

        <View style={[styles.actionsRow, { gap: spacing.xs }]}>
          {hasCancelReason ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation?.();
                onPressCancelReason();
              }}
              hitSlop={4}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.pill,
                {
                  backgroundColor: pressed
                    ? colors.border.default
                    : colors.surface.sunken,
                  borderColor: colors.border.default,
                  borderRadius: radius.full,
                  paddingHorizontal: spacing.md,
                },
              ]}
            >
              <ThemedText variant="small" color="primary">
                {APP_STRINGS.orders.viewCancelReason}
              </ThemedText>
            </Pressable>
          ) : (
            <Pressable
              onPress={(e) => {
                e.stopPropagation?.();
                onPressDetails();
              }}
              hitSlop={4}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.pill,
                {
                  backgroundColor: pressed
                    ? colors.border.default
                    : colors.surface.sunken,
                  borderColor: colors.border.default,
                  borderRadius: radius.full,
                  paddingHorizontal: spacing.md,
                },
              ]}
            >
              <ThemedText variant="small" color="primary">
                {APP_STRINGS.orders.detailsShort}
              </ThemedText>
            </Pressable>
          )}

          {!isEnded ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation?.();
                onPressTrack();
              }}
              hitSlop={4}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.pill,
                {
                  backgroundColor: pressed
                    ? colors.brand.primaryPressed
                    : colors.brand.primary,
                  borderColor: colors.brand.primary,
                  borderRadius: radius.full,
                  paddingHorizontal: spacing.md,
                },
              ]}
            >
              <ThemedText
                variant="small"
                style={{ color: colors.brand.onPrimary }}
              >
                {APP_STRINGS.orders.trackShort}
              </ThemedText>
            </Pressable>
          ) : (
            <Pressable
              disabled={isReordering || isReorderDisabled}
              onPress={(e) => {
                e.stopPropagation?.();
                onPressReorder();
              }}
              hitSlop={4}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.pill,
                {
                  backgroundColor: colors.brand.primarySoft,
                  borderColor: colors.brand.primarySoft,
                  borderRadius: radius.full,
                  paddingHorizontal: spacing.md,
                  opacity: isReorderDisabled ? 0.55 : pressed ? 0.85 : 1,
                },
              ]}
            >
              {isReordering ? (
                <ActivityIndicator
                  size="small"
                  color={colors.brand.onPrimarySoft}
                />
              ) : (
                <ThemedText
                  variant="small"
                  style={{ color: colors.brand.onPrimarySoft }}
                >
                  {APP_STRINGS.orders.reorder}
                </ThemedText>
              )}
            </Pressable>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderCurve: "continuous",
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    flexShrink: 1,
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 0,
  },
  pill: {
    minHeight: 32,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    borderCurve: "continuous",
  },
});
