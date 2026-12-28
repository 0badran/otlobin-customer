import Ionicons from "@expo/vector-icons/Ionicons";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppTopHeader } from "@/components/domain/app-top-header";
import { FeaturedProductCard } from "@/components/domain/featured-product-card";
import { HomeBannerCarousel } from "@/components/domain/home-banner-carousel";
import { StoreCard } from "@/components/domain/store-card";
import { AnimatedSearchPlaceholder } from "@/components/ui/animated-search-placeholder";
import { MediaThumb } from "@/components/ui/media-thumb";
import { NoticeBanner } from "@/components/ui/notice-banner";
import { ResponsiveContainer } from "@/components/ui/responsive-container";
import { SectionHeader } from "@/components/ui/section-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { ThemedText } from "@/components/ui/themed-text";
import { ThemedView } from "@/components/ui/themed-view";
import { APP_STRINGS } from "@/constants/strings";
import { useAuth } from "@/contexts/auth-context";
import {
  useCheckServiceArea,
  useHomeFeed,
} from "@/hooks/fetch-hooks/use-catalog";
import { useNotificationsInfinite } from "@/hooks/fetch-hooks/use-notifications";
import { chunkItems, useResponsive } from "@/hooks/use-responsive";
import { useSelectedAddress } from "@/hooks/use-selected-address";
import { useTheme } from "@/hooks/use-theme";
import { getArabicErrorMessage } from "@/utils/api-errors";

export default function HomeScreen() {
  const { push } = useRouter();
  const { colors, radius, spacing } = useTheme();
  const {
    isTablet,
    useTopNav,
    categorySize,
    productColumns,
    storeColumns,
  } = useResponsive();
  const sectionPaddingX = isTablet ? spacing.xl : spacing.lg;
  const { isAuthenticated } = useAuth();
  const { selectedAddress, isLoading: isAddressesLoading } = useSelectedAddress();
  const { refetch: refetchNotifs } = useNotificationsInfinite();
  const [deviceCoords, setDeviceCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  useEffect(() => {
    if (Platform.OS === "web" || selectedAddress || isAddressesLoading) {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== "granted" || cancelled) return;
        const pos = await Location.getLastKnownPositionAsync();
        if (!pos || cancelled) return;
        setDeviceCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      } catch {
        // Silent check: do not interrupt Home if GPS is unavailable
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedAddress, isAddressesLoading]);

  const { data: deviceCoverage, refetch: refetchDeviceCoverage } =
    useCheckServiceArea(selectedAddress ? null : deviceCoords);

  const homeQueryParams = useMemo(
    () => ({
      lat: selectedAddress?.lat,
      lng: selectedAddress?.lng,
      storesLimit: 10,
      featuredLimit: 6,
    }),
    [selectedAddress?.lat, selectedAddress?.lng],
  );

  const {
    data: homeData,
    isLoading,
    error,
    refetch,
    isRefetching,
  } = useHomeFeed(homeQueryParams);

  const banners = homeData?.banners ?? [];
  const categories = useMemo(
    () =>
      [...(homeData?.categories ?? [])].sort(
        (a, b) => a.sortOrder - b.sortOrder,
      ),
    [homeData?.categories],
  );
  const nearbyStores = useMemo(
    () => homeData?.nearbyStores ?? [],
    [homeData?.nearbyStores],
  );
  const storeRows = useMemo(
    () => chunkItems(nearbyStores, storeColumns),
    [nearbyStores, storeColumns],
  );
  const featuredRows = useMemo(
    () => chunkItems(homeData?.featuredProducts ?? [], productColumns),
    [homeData?.featuredProducts, productColumns],
  );

  const handleRefresh = () => {
    void refetch();
    if (!selectedAddress && deviceCoords) {
      void refetchDeviceCoverage();
    }
    if (isAuthenticated) {
      void refetchNotifs();
    }
  };

  const outOfCoverageBannerMessage = selectedAddress
    ? homeData?.serviceCoverage?.supported === false
      ? (homeData.serviceCoverage.message ??
        APP_STRINGS.home.outOfCoverageNotice)
      : null
    : deviceCoverage?.supported === false
      ? (deviceCoverage.message ?? APP_STRINGS.home.outOfCoverageNotice)
      : null;

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView
        edges={["top", "left", "right"]}
        style={[styles.flex, { backgroundColor: colors.surface.raised }]}
      >
        <AppTopHeader
          deliveryTime={homeData?.deliveryTime}
          baseDeliveryMinutes={homeData?.deliveryTime?.baseDeliveryMinutes}
        />

        <ThemedView style={styles.flex}>
          {isLoading && !homeData ? (
            <LoadingState />
          ) : error && !homeData ? (
            <ErrorState
              message={getArabicErrorMessage(error)}
              onRetry={refetch}
            />
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingTop: isTablet ? spacing.lg : spacing.md,
                paddingBottom: useTopNav ? spacing.xl : spacing.xxxl + 40,
              }}
              refreshControl={
                <RefreshControl
                  refreshing={isRefetching}
                  onRefresh={handleRefresh}
                  tintColor={colors.brand.secondary}
                />
              }
            >
              <ResponsiveContainer
                variant="wide"
                style={{ gap: isTablet ? spacing.section : spacing.xl }}
              >
              {outOfCoverageBannerMessage ? (
                <View style={{ paddingHorizontal: sectionPaddingX }}>
                  <NoticeBanner
                    tone="warning"
                    message={outOfCoverageBannerMessage}
                    actionLabel={APP_STRINGS.home.changeAddressAction}
                    onAction={() =>
                      push(isAuthenticated ? "/addresses" : "/(auth)/login")
                    }
                  />
                </View>
              ) : null}

              {/* Search Bar */}
              <View style={{ paddingHorizontal: sectionPaddingX }}>
                <Pressable
                  onPress={() => push("/search")}
                  style={[
                    styles.searchBar,
                    {
                      backgroundColor: colors.surface.raised,
                      borderColor: colors.border.default,
                      borderRadius: radius.full,
                      paddingHorizontal: spacing.lg,
                      paddingVertical: spacing.sm,
                      minHeight: 46,
                      gap: spacing.sm,
                    },
                  ]}
                >
                  <Ionicons
                    name="search-outline"
                    size={19}
                    color={colors.text.muted}
                  />
                  <AnimatedSearchPlaceholder
                    items={APP_STRINGS.search.animatedPlaceholders}
                  />
                </Pressable>
              </View>

              {/* Banners Carousel */}
              {banners.length > 0 ? (
                <View style={{ paddingHorizontal: sectionPaddingX }}>
                  <HomeBannerCarousel banners={banners} />
                </View>
              ) : null}

              {/* Circular Categories Row */}
              {categories.length > 0 ? (
                isTablet && categories.length <= 4 ? (
                  <View
                    style={[
                      styles.categoryGridRow,
                      {
                        paddingHorizontal: sectionPaddingX,
                        gap: spacing.lg,
                      },
                    ]}
                  >
                    {categories.map((cat) => (
                      <Pressable
                        key={cat.id}
                        onPress={() =>
                          push({
                            pathname: "/(tabs)/stores",
                            params: { categoryId: String(cat.id) },
                          })
                        }
                        style={[styles.categoryGridItem, { gap: spacing.xs }]}
                      >
                        <MediaThumb
                          url={cat.iconUrl}
                          size={categorySize}
                          borderRadius={radius.full}
                          bordered
                          fallbackIcon="storefront-outline"
                          fallbackIconSize={28}
                          fallbackIconColor={colors.brand.secondary}
                        />
                        <ThemedText
                          variant="small"
                          numberOfLines={1}
                          style={styles.categoryLabel}
                        >
                          {cat.name}
                        </ThemedText>
                      </Pressable>
                    ))}
                  </View>
                ) : (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={[
                      isTablet ? styles.categoryScrollTablet : null,
                      {
                        paddingHorizontal: sectionPaddingX,
                        gap: isTablet ? spacing.lg : spacing.md,
                      },
                    ]}
                  >
                    {categories.map((cat) => (
                      <Pressable
                        key={cat.id}
                        onPress={() =>
                          push({
                            pathname: "/(tabs)/stores",
                            params: { categoryId: String(cat.id) },
                          })
                        }
                        style={[
                          styles.categoryItem,
                          {
                            width: isTablet ? categorySize + 12 : 74,
                            gap: spacing.xs,
                          },
                        ]}
                      >
                        <MediaThumb
                          url={cat.iconUrl}
                          size={isTablet ? categorySize : 68}
                          borderRadius={radius.full}
                          bordered
                          fallbackIcon="storefront-outline"
                          fallbackIconSize={isTablet ? 28 : 26}
                          fallbackIconColor={colors.brand.secondary}
                        />
                        <ThemedText
                          variant="small"
                          numberOfLines={1}
                          style={styles.categoryLabel}
                        >
                          {cat.name}
                        </ThemedText>
                      </Pressable>
                    ))}
                  </ScrollView>
                )
              ) : null}

              {/* Nearby Stores Section */}
              <View style={{ paddingHorizontal: sectionPaddingX, gap: spacing.md }}>
                <SectionHeader
                  title={APP_STRINGS.home.nearbyStoresTitle}
                  actionLabel={APP_STRINGS.home.viewStoresAction}
                  onAction={() => push("/(tabs)/stores")}
                />

                {nearbyStores.length === 0 ? (
                  <EmptyState
                    icon="storefront-outline"
                    title={APP_STRINGS.home.emptyStoresTitle}
                    subtitle={APP_STRINGS.home.emptyStoresSubtitle}
                  />
                ) : (
                  <View style={{ gap: spacing.md }}>
                    {storeRows.map((row, rowIndex) => (
                      <View
                        key={`store-row-${rowIndex}`}
                        style={[styles.gridRow, { gap: spacing.md }]}
                      >
                        {row.map((store) => (
                          <View key={store.id} style={styles.flex}>
                            <StoreCard
                              store={store}
                              fillHeight
                              onPress={(id) => push(`/store/${id}`)}
                            />
                          </View>
                        ))}
                        {Array.from({ length: storeColumns - row.length }).map((_, i) => (
                          <View key={`store-pad-${rowIndex}-${i}`} style={styles.flex} />
                        ))}
                      </View>
                    ))}
                  </View>
                )}
              </View>

              {/* Featured Products Responsive Grid Section */}
              {featuredRows.length > 0 ? (
                <View
                  style={{ paddingHorizontal: sectionPaddingX, gap: spacing.md }}
                >
                  <SectionHeader
                    title={APP_STRINGS.home.featuredProductsTitle}
                    actionLabel={APP_STRINGS.home.browseStoresAction}
                    onAction={() => push("/(tabs)/stores")}
                  />

                  <View style={{ gap: spacing.md }}>
                    {featuredRows.map((row, rowIndex) => (
                      <View
                        key={`featured-row-${rowIndex}`}
                        style={[styles.gridRow, { gap: spacing.md }]}
                      >
                        {row.map((product) => (
                          <FeaturedProductCard
                            key={`${product.storeId}-${product.productId}-${product.variantId}`}
                            item={product}
                            onPressProduct={(productId) =>
                              push(`/product/${productId}`)
                            }
                            onPressStore={(storeId) =>
                              push(`/store/${storeId}`)
                            }
                          />
                        ))}
                        {Array.from({ length: productColumns - row.length }).map((_, i) => (
                          <View key={`featured-pad-${rowIndex}-${i}`} style={styles.flex} />
                        ))}
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}
              </ResponsiveContainer>
            </ScrollView>
          )}
        </ThemedView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderCurve: "continuous",
    minHeight: 46,
  },
  categoryGridRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  categoryGridItem: {
    flex: 1,
    alignItems: "center",
  },
  categoryScrollTablet: {
    minWidth: "100%",
    justifyContent: "space-evenly",
  },
  categoryItem: {
    width: 74,
    alignItems: "center",
  },
  categoryLabel: {
    textAlign: "center",
  },
  gridRow: {
    flexDirection: "row",
    alignItems: "stretch",
  },
});
