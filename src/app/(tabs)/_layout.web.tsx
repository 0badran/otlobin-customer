import Ionicons from "@expo/vector-icons/Ionicons";
import { usePathname } from "expo-router";
import { TabList, Tabs, TabSlot, TabTrigger } from "expo-router/ui";
import React from "react";
import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/ui/themed-text";
import { APP_STRINGS } from "@/constants/strings";
import { useCartItemsCount } from "@/hooks/fetch-hooks/use-cart";
import { useResponsive } from "@/hooks/use-responsive";
import { useTheme } from "@/hooks/use-theme";

export const unstable_settings = {
  anchor: "index",
};

interface WebTabContentProps {
  label: string;
  active: boolean;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
  badgeCount?: number;
}

function WebTabContent({
  label,
  active,
  icon,
  activeIcon,
  badgeCount = 0,
}: WebTabContentProps) {
  const { colors, radius, spacing } = useTheme();
  const tint = active ? colors.brand.primary : colors.text.muted;

  return (
    <View style={[styles.tabContent, { gap: spacing.xxs }]}>
      <View style={styles.iconWrap}>
        <Ionicons name={active ? activeIcon : icon} size={22} color={tint} />
        {badgeCount > 0 ? (
          <View
            style={[
              styles.badge,
              {
                backgroundColor: colors.brand.primary,
                borderRadius: radius.full,
                paddingHorizontal: spacing.xs,
              },
            ]}
          >
            <ThemedText
              variant="small"
              color="onPrimary"
              style={styles.badgeText}
            >
              {badgeCount}
            </ThemedText>
          </View>
        ) : null}
      </View>
      <ThemedText variant="small" style={{ color: tint }}>
        {label}
      </ThemedText>
    </View>
  );
}

export default function TabsWebLayout() {
  const pathname = usePathname();
  const { colors, spacing } = useTheme();
  const { useTopNav } = useResponsive();
  const totalItems = useCartItemsCount();

  return (
    <Tabs style={styles.root}>
      <TabSlot />
      <TabList
        style={[
          styles.tabList,
          useTopNav ? styles.hiddenTabList : null,
          {
            backgroundColor: colors.surface.raised,
            borderTopColor: colors.border.default,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.sm,
          },
        ]}
      >
        <TabTrigger name="index" href="/" style={styles.tabItem}>
          <WebTabContent
            label={APP_STRINGS.tabs.home}
            active={pathname === "/" || pathname === "/index"}
            icon="home-outline"
            activeIcon="home"
          />
        </TabTrigger>
        <TabTrigger name="stores" href="/(tabs)/stores" style={styles.tabItem}>
          <WebTabContent
            label={APP_STRINGS.tabs.stores}
            active={pathname === "/stores"}
            icon="storefront-outline"
            activeIcon="storefront"
          />
        </TabTrigger>
        <TabTrigger name="cart" href="/(tabs)/cart" style={styles.tabItem}>
          <WebTabContent
            label={APP_STRINGS.tabs.cart}
            active={pathname === "/cart"}
            icon="basket-outline"
            activeIcon="basket"
            badgeCount={totalItems}
          />
        </TabTrigger>
        <TabTrigger name="profile" href="/(tabs)/profile" style={styles.tabItem}>
          <WebTabContent
            label={APP_STRINGS.tabs.profile}
            active={pathname === "/profile"}
            icon="person-outline"
            activeIcon="person"
          />
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  tabList: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    borderTopWidth: 1,
  },
  hiddenTabList: {
    display: "none",
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  tabContent: {
    alignItems: "center",
    justifyContent: "center",
  },
  iconWrap: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -4,
    end: -14,
    minWidth: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    fontVariant: ["tabular-nums"],
  },
});
