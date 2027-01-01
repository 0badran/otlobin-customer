import { StyleSheet, View } from "react-native";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ThemedText } from "@/components/ui/themed-text";
import { APP_STRINGS, STOP_STATUS_LABELS } from "@/constants/strings";
import { useTheme } from "@/hooks/use-theme";
import type { OrderDetailStop } from "@/types/api";
import { formatPricePiasters } from "@/utils/formatters";
import {
  formatOrderItemLabel,
  getStopStatusColor,
  isDroppedStopStatus,
} from "@/utils/order-detail";

interface OrderStopCardProps {
  stop: OrderDetailStop;
}

export function OrderStopCard({ stop }: OrderStopCardProps) {
  const { colors, spacing } = useTheme();
  const isDropped = isDroppedStopStatus(stop.status);
  const statusColor = getStopStatusColor(stop.status, colors);

  return (
    <Card
      padding="md"
      style={{
        gap: spacing.md,
        opacity: isDropped ? 0.72 : 1,
      }}
    >
      <View style={{ gap: spacing.xxs }}>
        <View style={[styles.rowBetween, { gap: spacing.sm }]}>
          <ThemedText variant="subtitle" style={styles.flex}>
            {stop.storeName}
          </ThemedText>
          <ThemedText variant="small" style={{ color: statusColor }}>
            {STOP_STATUS_LABELS[stop.status]}
          </ThemedText>
        </View>
        {isDropped && stop.cancelReason?.trim() ? (
          <ThemedText variant="small" color="danger">
            {`${APP_STRINGS.orders.cancelReasonPrefix} ${stop.cancelReason.trim()}`}
          </ThemedText>
        ) : null}
      </View>

      <View
        style={{
          borderTopWidth: 1,
          borderTopColor: colors.border.subtle,
          paddingTop: spacing.sm,
          gap: spacing.sm,
        }}
      >
        {stop.items.map((item) => {
          const hasBadges = item.isRemovedByStore || item.isSubstituted;
          const hasNotes = Boolean(item.notes?.trim());

          return (
            <View
              key={item.id}
              style={{
                gap: spacing.xxs,
                opacity: item.isRemovedByStore ? 0.55 : 1,
              }}
            >
              <View style={[styles.rowBetween, { gap: spacing.md }]}>
                <ThemedText
                  variant="body"
                  style={[
                    styles.flex,
                    item.isRemovedByStore
                      ? { textDecorationLine: "line-through" }
                      : undefined,
                  ]}
                >
                  {formatOrderItemLabel(item)}
                </ThemedText>
                <ThemedText variant="label">
                  {formatPricePiasters(item.totalPricePiasters)}
                </ThemedText>
              </View>

              {hasNotes ? (
                <ThemedText variant="small" color="muted">
                  {item.notes?.trim()}
                </ThemedText>
              ) : null}

              {hasBadges ? (
                <View style={[styles.badgesRow, { gap: spacing.xs }]}>
                  {item.isRemovedByStore ? (
                    <Badge
                      label={APP_STRINGS.orders.removedByStore}
                      tone="danger"
                    />
                  ) : null}
                  {item.isSubstituted ? (
                    <Badge
                      label={APP_STRINGS.orders.substitutedBadge}
                      tone="info"
                    />
                  ) : null}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </Card>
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
  badgesRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },
});
