import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/ui/themed-text";
import { APP_STRINGS } from "@/constants/strings";
import { useOrderTracking } from "@/hooks/fetch-hooks/use-orders";
import { useTheme } from "@/hooks/use-theme";
import type { CustomerOrderListItem } from "@/types/api";
import {
  formatEtaRange,
  formatPricePiasters,
  formatTimeArabic,
} from "@/utils/formatters";

interface ProfileActiveOrderBannerProps {
  order: CustomerOrderListItem;
  onPress: () => void;
}

export function ProfileActiveOrderBanner({
  order,
  onPress,
}: ProfileActiveOrderBannerProps) {
  const { colors, radius, spacing } = useTheme();
  const { data: trackingData } = useOrderTracking(order.id);

  const etaRange = trackingData?.trackingMetrics?.etaRangeMinutes;
  const etaText =
    etaRange && etaRange.min > 0 && etaRange.max >= etaRange.min
      ? `${APP_STRINGS.profile.arrivesInPrefix} ${formatEtaRange(etaRange.min, etaRange.max)}`
      : order.estimatedDeliveryAt
        ? `${APP_STRINGS.profile.arrivesInPrefix} ${formatTimeArabic(order.estimatedDeliveryAt)}`
        : null;

  const subtitle = [
    etaText,
    formatPricePiasters(order.totalCustomerDuePiasters),
  ]
    .filter(Boolean)
    .join(" • ");

  const isOutForDelivery = order.displayStatus === "out_for_delivery";
  const headline = isOutForDelivery
    ? `${APP_STRINGS.profile.activeOrderOnTheWay} #${order.orderNumber}`
    : `${APP_STRINGS.profile.activeOrderPreparing} #${order.orderNumber}`;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.banner,
        {
          backgroundColor: colors.brand.primarySoft,
          borderColor: colors.brand.inversePrimary,
          borderRadius: radius.xl,
          padding: spacing.md,
          gap: spacing.md,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: colors.surface.raised,
            borderRadius: radius.full,
          },
        ]}
      >
        <Ionicons
          name={isOutForDelivery ? "bicycle-outline" : "cube-outline"}
          size={22}
          color={colors.brand.primary}
        />
      </View>

      <View style={[styles.flex, { gap: spacing.xxs }]}>
        <ThemedText
          variant="subtitle"
          numberOfLines={1}
          style={{ color: colors.brand.primary }}
        >
          {headline}
        </ThemedText>
        <ThemedText variant="caption" color="secondary" numberOfLines={1}>
          {subtitle}
        </ThemedText>
      </View>

      <Ionicons name="arrow-back" size={20} color={colors.brand.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderCurve: "continuous",
  },
  iconCircle: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});
