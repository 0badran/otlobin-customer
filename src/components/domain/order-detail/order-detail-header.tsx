import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { OrderStatusBadge } from "@/components/ui/badge";
import { HeaderBackButton } from "@/components/ui/header-back-button";
import { ThemedText } from "@/components/ui/themed-text";
import { APP_STRINGS } from "@/constants/strings";
import { useTheme } from "@/hooks/use-theme";
import type { CustomerDisplayStatus } from "@/types/api";

interface OrderDetailHeaderProps {
  orderNumber: string;
  displayStatus: CustomerDisplayStatus;
}

export function OrderDetailHeader({
  orderNumber,
  displayStatus,
}: OrderDetailHeaderProps) {
  const { colors, spacing } = useTheme();

  return (
    <SafeAreaView
      edges={["top"]}
      style={{
        backgroundColor: colors.surface.raised,
        borderBottomWidth: 1,
        borderBottomColor: colors.border.subtle,
      }}
    >
      <View
        style={[
          styles.rowBetween,
          {
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
            gap: spacing.md,
          },
        ]}
      >
        <View style={[styles.row, { gap: spacing.md, flex: 1 }]}>
          <HeaderBackButton />
          <View style={styles.titleStack}>
            <ThemedText variant="title">
              {APP_STRINGS.orders.detailsTitle}
            </ThemedText>
            <ThemedText variant="mono" style={{ color: colors.brand.primary }}>
              {`#${orderNumber}`}
            </ThemedText>
          </View>
        </View>

        <OrderStatusBadge status={displayStatus} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  titleStack: {
    gap: 2,
  },
});
