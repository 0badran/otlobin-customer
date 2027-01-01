import { Badge } from "@/components/ui/badge";
import { BrandAvatar, BrandWordmark } from "@/components/ui/brand-logo";
import { Button } from "@/components/ui/button";
import { CloseButton } from "@/components/ui/close-button";
import { NoticeBanner } from "@/components/ui/notice-banner";
import { SearchInput } from "@/components/ui/search-input";
import { SectionHeader } from "@/components/ui/section-header";
import { ThemedText } from "@/components/ui/themed-text";
import { APP_STRINGS } from "@/constants/strings";
import { useAuth } from "@/contexts/auth-context";
import { useCartItemsCount } from "@/hooks/fetch-hooks/use-cart";
import {
  useAppSettings,
  useDeliveryAreas,
} from "@/hooks/fetch-hooks/use-catalog";
import { useNotificationsInfinite } from "@/hooks/fetch-hooks/use-notifications";
import { useResponsive } from "@/hooks/use-responsive";
import { useSelectedAddress } from "@/hooks/use-selected-address";
import { useTheme } from "@/hooks/use-theme";
import type { DeliveryTimeInfo } from "@/types/api";
import { getArabicErrorMessage } from "@/utils/api-errors";
import { formatEtaRange, formatPricePiasters } from "@/utils/formatters";
import {
  formatAddressLine,
  normalizeArabicForMatch,
} from "@/utils/reverse-geocode";
import Ionicons from "@expo/vector-icons/Ionicons";
import { usePathname, useRouter, type Href } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

interface AppTopHeaderProps {
  /** Overrides delivery time info when already loaded by the parent feed (e.g. Home). */
  deliveryTime?: DeliveryTimeInfo;
  /** Overrides `baseDeliveryMinutes` when already loaded by the parent feed (e.g. Home). */
  baseDeliveryMinutes?: number;
  /** Optional content rendered directly below the brand/bell row (e.g. search pill on Home). */
  bottomSlot?: React.ReactNode;
}

/**
 * Shared top header matching the EngZz Home & Stores designs:
 * circular brand avatar, wordmark, backend delivery-time pill, address selector modal, and bell.
 */
export function AppTopHeader({
  deliveryTime,
  baseDeliveryMinutes,
  bottomSlot,
}: AppTopHeaderProps) {
  const { push, navigate } = useRouter();
  const pathname = usePathname();
  const { colors, layout, radius, spacing } = useTheme();
  const { isTablet, useTopNav } = useResponsive();
  const totalCartItems = useCartItemsCount();
  const headerPaddingX = isTablet ? spacing.xl : spacing.lg;

  const tabletNavItems: {
    key: string;
    label: string;
    href: Href;
    active: boolean;
    icon: keyof typeof Ionicons.glyphMap;
    activeIcon: keyof typeof Ionicons.glyphMap;
    badgeCount?: number;
  }[] = [
    {
      key: "home",
      label: APP_STRINGS.tabs.home,
      href: "/",
      active: pathname === "/" || pathname === "/index",
      icon: "home-outline",
      activeIcon: "home",
    },
    {
      key: "stores",
      label: APP_STRINGS.tabs.stores,
      href: "/(tabs)/stores",
      active: pathname === "/stores",
      icon: "storefront-outline",
      activeIcon: "storefront",
    },
    {
      key: "cart",
      label: APP_STRINGS.tabs.cart,
      href: "/(tabs)/cart",
      active: pathname === "/cart",
      icon: "basket-outline",
      activeIcon: "basket",
      badgeCount: totalCartItems,
    },
    {
      key: "profile",
      label: APP_STRINGS.tabs.profile,
      href: "/(tabs)/profile",
      active: pathname === "/profile",
      icon: "person-outline",
      activeIcon: "person",
    },
  ];
  const {
    isAuthenticated,
    selectedAreaId,
    setSelectedAreaId,
    setSelectedAddressId,
  } = useAuth();

  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [areaSearchQuery, setAreaSearchQuery] = useState("");

  const closeLocationModal = () => {
    setLocationModalVisible(false);
    setAreaSearchQuery("");
  };

  const { data: notifData } = useNotificationsInfinite();
  const { addresses: savedAddresses, selectedAddress } = useSelectedAddress();
  const { data: appSettings } = useAppSettings(
    selectedAddress
      ? { lat: selectedAddress.lat, lng: selectedAddress.lng }
      : undefined,
  );

  const resolvedDeliveryTime = deliveryTime ?? appSettings?.deliveryTime;
  const resolvedMinMinutes = resolvedDeliveryTime?.minMinutes;
  const resolvedMaxMinutes = resolvedDeliveryTime?.maxMinutes;
  const resolvedMinutes =
    resolvedDeliveryTime?.baseDeliveryMinutes ??
    baseDeliveryMinutes ??
    appSettings?.baseDeliveryMinutes;

  const deliveryTimeBadgeLabel =
    typeof resolvedMinMinutes === "number" &&
    typeof resolvedMaxMinutes === "number" &&
    resolvedMinMinutes > 0 &&
    resolvedMaxMinutes >= resolvedMinMinutes
      ? formatEtaRange(resolvedMinMinutes, resolvedMaxMinutes)
      : typeof resolvedMinutes === "number" && resolvedMinutes > 0
        ? `${resolvedMinutes} ${APP_STRINGS.home.shortMinutesUnit}`
        : null;

  const shouldFetchAreas =
    locationModalVisible || Boolean(selectedAddress || selectedAreaId);

  const {
    data: areasData,
    isLoading: areasLoading,
    isFetching: areasFetching,
    error: areasError,
    refetch: refetchAreas,
  } = useDeliveryAreas(shouldFetchAreas);

  const areas = useMemo(() => areasData?.areas ?? [], [areasData?.areas]);

  const filteredAreas = useMemo(() => {
    const normalized = normalizeArabicForMatch(areaSearchQuery);
    if (!normalized) return areas;
    return areas.filter((area) => {
      const name = normalizeArabicForMatch(area.name);
      const zone = normalizeArabicForMatch(area.zoneName);
      return name.includes(normalized) || zone.includes(normalized);
    });
  }, [areas, areaSearchQuery]);

  const selectedArea = useMemo(() => {
    if (!areas.length) return null;
    return areas.find((a) => a.id === selectedAreaId) ?? null;
  }, [areas, selectedAreaId]);

  const activeArea = useMemo(() => {
    if (!areas.length) return null;
    if (selectedAddress) {
      return areas.find((a) => a.id === selectedAddress.areaId) ?? selectedArea;
    }
    return selectedArea;
  }, [areas, selectedAddress, selectedArea]);

  const handleOpenLocationModal = () => {
    setLocationModalVisible(true);
    if (shouldFetchAreas && (!areas.length || areasError)) {
      void refetchAreas();
    }
  };

  const headerDeliveryFeePiasters =
    areasData?.showDeliveryFeeBeforeCart &&
    activeArea?.baseDeliveryFeePiasters !== undefined
      ? activeArea.baseDeliveryFeePiasters
      : null;

  const unreadCount = notifData?.pages[0]?.unreadCount ?? 0;

  const hasLocationLabel = Boolean(selectedAddress || selectedArea);
  const locationLabel = selectedAddress
    ? formatAddressLine({
        areaName: selectedAddress.areaName,
        areaMatchType: selectedAddress.areaMatchType,
        street: selectedAddress.street,
        separator: "، ",
      })
    : selectedArea
      ? selectedArea.name
      : APP_STRINGS.home.chooseDeliveryAddress;

  return (
    <>
      <View
        style={[
          styles.topHeader,
          {
            backgroundColor: colors.surface.raised,
            borderBottomColor: colors.border.subtle,
            paddingHorizontal: headerPaddingX,
            paddingTop: spacing.sm,
            paddingBottom: spacing.md,
          },
        ]}
      >
        <View
          style={[
            styles.headerInner,
            {
              maxWidth: layout.maxContentWidth,
              gap: spacing.md,
            },
          ]}
        >
          <View style={[styles.topBar, { gap: spacing.sm }]}>
            <View style={[styles.brandCluster, { gap: spacing.sm }]}>
              <BrandAvatar size={useTopNav ? 44 : 52} />
              <View style={[styles.brandMeta, { gap: spacing.xxs }]}>
                <View style={[styles.wordmarkLine, { gap: spacing.xs }]}>
                  <BrandWordmark />
                  {deliveryTimeBadgeLabel ? (
                    <View
                      style={[
                        styles.deliveryBadge,
                        {
                          backgroundColor: colors.status.successSoft,
                          borderRadius: radius.full,
                          paddingHorizontal: spacing.sm,
                          paddingVertical: spacing.xxs,
                        },
                      ]}
                    >
                      <ThemedText
                        variant="small"
                        style={[
                          styles.tabularText,
                          { color: colors.status.onSuccessSoft },
                        ]}
                      >
                        {deliveryTimeBadgeLabel}
                      </ThemedText>
                    </View>
                  ) : null}
                  {headerDeliveryFeePiasters !== null ? (
                    <View
                      style={[
                        styles.deliveryBadge,
                        {
                          backgroundColor: colors.status.warningSoft,
                          borderRadius: radius.full,
                          paddingHorizontal: spacing.sm,
                          paddingVertical: spacing.xxs,
                        },
                      ]}
                    >
                      <ThemedText
                        variant="small"
                        style={[
                          styles.tabularText,
                          { color: colors.status.onWarningSoft },
                        ]}
                      >
                        {formatPricePiasters(headerDeliveryFeePiasters)}
                      </ThemedText>
                    </View>
                  ) : null}
                </View>

                <Pressable
                  onPress={handleOpenLocationModal}
                  hitSlop={6}
                  style={[
                    styles.locationBtn,
                    !hasLocationLabel
                      ? {
                          backgroundColor: colors.brand.primarySoft,
                          borderColor: colors.brand.inversePrimary,
                          borderWidth: 1,
                          borderRadius: radius.full,
                          paddingHorizontal: spacing.sm,
                          paddingVertical: spacing.xxs,
                        }
                      : null,
                    { gap: spacing.xxs },
                  ]}
                >
                  <Ionicons
                    name="location-outline"
                    size={14}
                    color={
                      hasLocationLabel
                        ? colors.brand.secondary
                        : colors.brand.primary
                    }
                  />
                  <ThemedText
                    variant="small"
                    numberOfLines={1}
                    style={[
                      styles.locationText,
                      {
                        color: hasLocationLabel
                          ? colors.text.secondary
                          : colors.brand.primary,
                      },
                    ]}
                  >
                    {locationLabel}
                  </ThemedText>
                  <Ionicons
                    name="chevron-down"
                    size={13}
                    color={
                      hasLocationLabel
                        ? colors.text.muted
                        : colors.brand.primary
                    }
                  />
                </Pressable>
              </View>
            </View>

            {useTopNav ? (
              <View style={[styles.tabletNav, { gap: spacing.lg }]}>
                {tabletNavItems.map((navItem) => {
                  const tint = navItem.active
                    ? colors.brand.primary
                    : colors.text.secondary;
                  return (
                    <Pressable
                      key={navItem.key}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: navItem.active }}
                      hitSlop={8}
                      onPress={() => navigate(navItem.href)}
                      style={[styles.tabletNavItem, { gap: spacing.xs }]}
                    >
                      <Ionicons
                        name={
                          navItem.active ? navItem.activeIcon : navItem.icon
                        }
                        size={18}
                        color={tint}
                      />
                      <ThemedText variant="label" style={{ color: tint }}>
                        {navItem.label}
                      </ThemedText>
                      {navItem.badgeCount && navItem.badgeCount > 0 ? (
                        <View
                          style={[
                            styles.navBadge,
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
                            style={styles.tabularText}
                          >
                            {navItem.badgeCount}
                          </ThemedText>
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            <Pressable
              onPress={() =>
                push(isAuthenticated ? "/notifications" : "/(auth)/login")
              }
              hitSlop={6}
              style={[
                styles.bellBtn,
                {
                  backgroundColor: colors.surface.subtle,
                  borderColor: colors.border.default,
                  borderRadius: radius.full,
                },
              ]}
            >
              <Ionicons
                name="notifications-outline"
                size={20}
                color={colors.text.primary}
              />
              {unreadCount > 0 ? (
                <View
                  style={[
                    styles.unreadDot,
                    { backgroundColor: colors.brand.primary },
                  ]}
                />
              ) : null}
            </Pressable>
          </View>

          {bottomSlot}
        </View>
      </View>

      {/* Address / Delivery Area Selector Modal */}
      <Modal
        visible={locationModalVisible}
        transparent
        animationType={isTablet ? "fade" : "slide"}
        onRequestClose={closeLocationModal}
      >
        <View
          style={[
            styles.modalBackdrop,
            isTablet ? styles.modalBackdropTablet : null,
          ]}
        >
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: colors.surface.raised,
                borderTopLeftRadius: radius.xl,
                borderTopRightRadius: radius.xl,
                borderBottomLeftRadius: isTablet ? radius.xl : 0,
                borderBottomRightRadius: isTablet ? radius.xl : 0,
                maxWidth: isTablet ? layout.maxModalWidth : undefined,
                width: "100%",
                padding: isTablet ? spacing.xl : spacing.lg,
                gap: spacing.md,
              },
            ]}
          >
            <SectionHeader
              title={APP_STRINGS.home.deliveryAreaLabel}
              rightSlot={<CloseButton onPress={closeLocationModal} />}
            />

            <ScrollView
              style={{ maxHeight: 420 }}
              contentContainerStyle={{ gap: spacing.md }}
              keyboardShouldPersistTaps="handled"
            >
              {isAuthenticated ? (
                <View style={{ gap: spacing.sm }}>
                  <ThemedText variant="subtitle">
                    {APP_STRINGS.home.savedAddressesTitle}
                  </ThemedText>

                  {savedAddresses.map((addr) => {
                    const isSelected = selectedAddress?.id === addr.id;
                    const isUnsupported = addr.isSupported === false;
                    const addressLine = formatAddressLine({
                      areaName: addr.areaName,
                      areaMatchType: addr.areaMatchType,
                      street: addr.street,
                    });
                    return (
                      <Pressable
                        key={addr.id}
                        onPress={async () => {
                          if (isUnsupported) {
                            closeLocationModal();
                            push({
                              pathname: "/addresses/form",
                              params: { id: String(addr.id) },
                            });
                            return;
                          }
                          await setSelectedAddressId(addr.id);
                          await setSelectedAreaId(addr.areaId);
                          closeLocationModal();
                        }}
                        style={[
                          styles.optionRow,
                          {
                            backgroundColor: isSelected
                              ? colors.brand.primarySoft
                              : colors.surface.default,
                            borderColor: isUnsupported
                              ? colors.status.warning
                              : isSelected
                                ? colors.border.focus
                                : colors.border.default,
                            borderRadius: radius.md,
                            padding: spacing.md,
                          },
                        ]}
                      >
                        <View style={[styles.flex, { gap: spacing.xxs }]}>
                          <View
                            style={[
                              styles.optionTitleRow,
                              { gap: spacing.xs, flexWrap: "wrap" },
                            ]}
                          >
                            <ThemedText variant="bodyMedium">
                              {addr.label}
                            </ThemedText>
                            {addr.isDefault ? (
                              <Badge
                                label={APP_STRINGS.addresses.defaultBadge}
                                tone="brand"
                              />
                            ) : null}
                            {isUnsupported ? (
                              <Badge
                                label={APP_STRINGS.addresses.unsupportedBadge}
                                tone="warning"
                              />
                            ) : null}
                          </View>
                          <ThemedText
                            variant="small"
                            color="muted"
                            numberOfLines={1}
                          >
                            {addressLine}
                          </ThemedText>
                        </View>
                        {isSelected && !isUnsupported ? (
                          <Ionicons
                            name="checkmark-circle"
                            size={20}
                            color={colors.brand.onPrimarySoft}
                          />
                        ) : null}
                      </Pressable>
                    );
                  })}

                  <Button
                    title={APP_STRINGS.home.addDeliveryAddressCta}
                    variant={
                      savedAddresses.length === 0 ? "primary" : "outline"
                    }
                    leftIcon={
                      <Ionicons
                        name="add-circle-outline"
                        size={18}
                        color={
                          savedAddresses.length === 0
                            ? colors.brand.onPrimary
                            : colors.text.primary
                        }
                      />
                    }
                    onPress={() => {
                      closeLocationModal();
                      push("/addresses/form");
                    }}
                  />
                </View>
              ) : (
                <Pressable
                  onPress={() => {
                    closeLocationModal();
                    push("/(auth)/login");
                  }}
                  style={[
                    styles.optionRow,
                    {
                      backgroundColor: colors.brand.primarySoft,
                      borderColor: colors.brand.inversePrimary,
                      borderRadius: radius.md,
                      padding: spacing.md,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.optionTitleRow,
                      styles.flex,
                      { gap: spacing.sm },
                    ]}
                  >
                    <Ionicons
                      name="location-outline"
                      size={20}
                      color={colors.brand.primary}
                    />
                    <ThemedText
                      variant="label"
                      style={{ color: colors.brand.primary, flex: 1 }}
                    >
                      {APP_STRINGS.home.loginToAddAddress}
                    </ThemedText>
                  </View>
                  <Ionicons
                    name="chevron-back"
                    size={16}
                    color={colors.brand.primary}
                  />
                </Pressable>
              )}

              <View style={{ gap: spacing.sm }}>
                <ThemedText variant="subtitle">
                  {APP_STRINGS.home.allAreas}
                </ThemedText>

                {areasLoading || (areasFetching && areas.length === 0) ? (
                  <View
                    style={[
                      styles.areasStateBox,
                      {
                        backgroundColor: colors.surface.default,
                        borderColor: colors.border.default,
                        borderRadius: radius.md,
                        padding: spacing.lg,
                        gap: spacing.sm,
                      },
                    ]}
                  >
                    <ActivityIndicator
                      size="small"
                      color={colors.brand.primary}
                    />
                    <ThemedText variant="small" color="muted">
                      {APP_STRINGS.common.loading}
                    </ThemedText>
                  </View>
                ) : areasError ? (
                  <NoticeBanner
                    tone="danger"
                    message={getArabicErrorMessage(areasError)}
                    actionLabel={APP_STRINGS.common.retry}
                    onAction={() => void refetchAreas()}
                    centered
                  />
                ) : areas.length === 0 ? (
                  <NoticeBanner
                    tone="neutral"
                    message={APP_STRINGS.home.emptyAreas}
                    actionLabel={APP_STRINGS.common.retry}
                    onAction={() => void refetchAreas()}
                    centered
                  />
                ) : (
                  <>
                    <SearchInput
                      value={areaSearchQuery}
                      onChangeText={setAreaSearchQuery}
                      placeholder={APP_STRINGS.addresses.searchAreaPlaceholder}
                    />
                    {filteredAreas.length === 0 ? (
                      <NoticeBanner
                        tone="neutral"
                        message={APP_STRINGS.addresses.noMatchingAreas}
                        centered
                      />
                    ) : (
                      filteredAreas.map((area) => {
                        const isSelected =
                          !selectedAddress && area.id === selectedAreaId;
                        return (
                          <Pressable
                            key={area.id}
                            onPress={async () => {
                              await setSelectedAreaId(area.id);
                              closeLocationModal();
                            }}
                            style={[
                              styles.optionRow,
                              {
                                backgroundColor: isSelected
                                  ? colors.brand.primarySoft
                                  : colors.surface.default,
                                borderColor: isSelected
                                  ? colors.border.focus
                                  : colors.border.default,
                                borderRadius: radius.md,
                                padding: spacing.md,
                              },
                            ]}
                          >
                            <View style={[styles.flex, { gap: spacing.xxs }]}>
                              <ThemedText variant="bodyMedium">
                                {area.name}
                              </ThemedText>
                              {area.description ? (
                                <ThemedText variant="small" color="muted">
                                  {area.description}
                                </ThemedText>
                              ) : (
                                <ThemedText variant="small" color="muted">
                                  {area.zoneName}
                                  {areasData?.showDeliveryFeeBeforeCart &&
                                  area.baseDeliveryFeePiasters !== undefined
                                    ? ` • ${formatPricePiasters(area.baseDeliveryFeePiasters)}`
                                    : ""}
                                </ThemedText>
                              )}
                            </View>
                            {isSelected ? (
                              <Ionicons
                                name="checkmark-circle"
                                size={20}
                                color={colors.brand.onPrimarySoft}
                              />
                            ) : null}
                          </Pressable>
                        );
                      })
                    )}
                  </>
                )}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  topHeader: {
    borderBottomWidth: 1,
  },
  headerInner: {
    width: "100%",
    alignSelf: "center",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandCluster: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
  },
  brandMeta: {
    flex: 1,
    minWidth: 0,
    alignItems: "flex-start",
  },
  wordmarkLine: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },
  tabletNav: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 0,
  },
  tabletNavItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  navBadge: {
    minWidth: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  tabularText: {
    fontVariant: ["tabular-nums"],
  },
  deliveryBadge: {
    borderCurve: "continuous",
  },
  locationBtn: {
    flexDirection: "row",
    alignItems: "center",
    maxWidth: "100%",
    borderCurve: "continuous",
  },
  locationText: {
    flexShrink: 1,
  },
  bellBtn: {
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadDot: {
    position: "absolute",
    top: 8,
    end: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(24, 24, 27, 0.45)",
    justifyContent: "flex-end",
  },
  modalBackdropTablet: {
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalSheet: {
    borderCurve: "continuous",
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderCurve: "continuous",
  },
  optionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  areasStateBox: {
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    borderCurve: "continuous",
  },
});
