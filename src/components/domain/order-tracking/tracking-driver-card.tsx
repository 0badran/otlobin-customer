import Ionicons from "@expo/vector-icons/Ionicons";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeInUp, LinearTransition } from "react-native-reanimated";

import { Card } from "@/components/ui/card";
import { ThemedText } from "@/components/ui/themed-text";
import { APP_STRINGS } from "@/constants/strings";
import { useTheme } from "@/hooks/use-theme";
import { showToast } from "@/stores/feedback-store";
import type { TrackingDriver } from "@/types/api";
import { getArabicErrorMessage } from "@/utils/api-errors";

interface TrackingDriverCardProps {
  driver: TrackingDriver | null;
}

export function TrackingDriverCard({ driver }: TrackingDriverCardProps) {
  const { colors, radius, spacing } = useTheme();
  const driverPhone = driver?.phone?.trim() ? driver.phone.trim() : null;

  const handleCallDriver = async () => {
    if (!driverPhone) return;
    try {
      await Linking.openURL(`tel:${driverPhone}`);
    } catch (err) {
      showToast({ message: getArabicErrorMessage(err), tone: "danger" });
    }
  };

  return (
    <Animated.View
      entering={FadeInUp.duration(260)}
      layout={LinearTransition.springify().damping(18).stiffness(140)}
    >
      <Card elevated>
        <View style={[styles.row, { gap: spacing.md }]}>
          <View
            style={[
              styles.driverAvatar,
              {
                backgroundColor: driver
                  ? colors.brand.secondarySoft
                  : colors.surface.sunken,
                borderRadius: radius.full,
              },
            ]}
          >
            <Ionicons
              name="person-outline"
              size={22}
              color={
                driver ? colors.brand.onSecondaryContainer : colors.text.muted
              }
            />
          </View>

          <View style={styles.infoStack}>
            <ThemedText variant="subtitle">
              {driver ? driver.name : APP_STRINGS.orders.driverTitle}
            </ThemedText>
            <ThemedText variant="small" color="muted">
              {driver
                ? APP_STRINGS.orders.driverSubtitle
                : APP_STRINGS.orders.driverDetailsSoon}
            </ThemedText>
          </View>

          {driverPhone ? (
            <Pressable
              onPress={() => void handleCallDriver()}
              accessibilityRole="button"
              accessibilityLabel={APP_STRINGS.orders.callDriverLabel}
              hitSlop={8}
              style={({ pressed }) => [
                styles.callButton,
                {
                  backgroundColor: colors.status.success,
                  borderRadius: radius.full,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Ionicons
                name="call-outline"
                size={20}
                color={colors.status.onSuccess}
              />
            </Pressable>
          ) : null}
        </View>
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  infoStack: {
    flex: 1,
    gap: 2,
  },
  driverAvatar: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  callButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});
