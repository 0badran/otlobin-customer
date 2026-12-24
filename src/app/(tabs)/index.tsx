import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useMemo } from "react";
import {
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
import { SectionHeader } from "@/components/ui/section-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { ThemedText } from "@/components/ui/themed-text";
import { ThemedView } from "@/components/ui/themed-view";
import { APP_STRINGS } from "@/constants/strings";
import { useAuth } from "@/contexts/auth-context";
import { useHomeFeed } from "@/hooks/fetch-hooks/use-catalog";
import { useNotificationsInfinite } from "@/hooks/fetch-hooks/use-notifications";
import { useSelectedAddress } from "@/hooks/use-selected-address";
import { useTheme } from "@/hooks/use-theme";
import type { FeaturedProductItem } from "@/types/api/otlobin";
import { getArabicErrorMessage } from "@/utils/api-errors";

function chunkPairs(items: FeaturedProductItem[]): FeaturedProductItem[][] {
  const rows: FeaturedProductItem[][] = [];
  for (let i = 0; i < items.length; i += 2) {
    rows.push(items.slice(i, i + 2));
  }
  return rows;
}

export default function HomeScreen() {
  const { push } = useRouter();
  const { colors, radius, spacing } = useTheme();
  const { isAuthenticated } = useAuth();
  const { selectedAddress } = useSelectedAddress();
  const { refetch: refetchNotifs } = useNotificationsInfinite();

  const homeQueryParams = useMemo(
    () => ({
      lat: selectedAddress?.lat,
      lng: selectedAddress?.lng,
      storesLimit: 10,
      featuredLimit: 10,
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
  const nearbyStores = homeData?.nearbyStores ?? [];
  const featuredRows = useMemo(
    () => chunkPairs(homeData?.featuredProducts ?? []),
    [homeData?.featuredProducts],
  );

  const handleRefresh = () => {
    void refetch();
    if (isAuthenticated) {
      void refetchNotifs();
    }
  };

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView
        edges={["top"]}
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
                paddingTop: spacing.md,
                paddingBottom: spacing.xxxl + 40,
                gap: spacing.xl,
              }}
              refreshControl={
                <RefreshControl
                  refreshing={isRefetching}
                  onRefresh={handleRefresh}
                  tintColor={colors.brand.secondary}
                />
              }
            >
              {/* Search Bar */}
              <View style={{ paddingHorizontal: spacing.lg }}>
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
                <View style={{ paddingHorizontal: spacing.lg }}>
                  <HomeBannerCarousel banners={banners} />
                </View>
              ) : null}

              {/* Circular Categories Row */}
              {categories.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{
                    paddingHorizontal: spacing.lg,
                    gap: spacing.md,
                  }}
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
                      style={[styles.categoryItem, { gap: spacing.xs }]}
                    >
                      <MediaThumb
                        url={cat.iconUrl}
                        size={68}
                        borderRadius={radius.full}
                        bordered
                        fallbackIcon="storefront-outline"
                        fallbackIconSize={26}
                        fallbackIconColor={colors.brand.secondary}
                      />
                      <ThemedText
                        variant="small"
                        numberOfLines={1}
                        style={styles.categoryLabel}
                      >
                        {cat.nameAr}
                      </ThemedText>
                    </Pressable>
                  ))}
                </ScrollView>
              ) : null}

              {/* Nearby Stores Section */}
              <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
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
                    {nearbyStores.map((store) => (
                      <StoreCard
                        key={store.id}
                        store={store}
                        onPress={(id) => push(`/store/${id}`)}
                      />
                    ))}
                  </View>
                )}
              </View>

              {/* Featured Products 2-Column Section */}
              {featuredRows.length > 0 ? (
                <View
                  style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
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
                        {row.length === 1 ? <View style={styles.flex} /> : null}
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}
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
