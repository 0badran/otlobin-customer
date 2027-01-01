import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { useCalendars } from "expo-localization";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FilterChip } from "@/components/ui/filter-chip";
import { PriceTag } from "@/components/ui/price-tag";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { ResponsiveContainer } from "@/components/ui/responsive-container";
import { SearchInput } from "@/components/ui/search-input";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { ThemedText } from "@/components/ui/themed-text";
import { ThemedView } from "@/components/ui/themed-view";
import { APP_STRINGS } from "@/constants/strings";
import { useAuth } from "@/contexts/auth-context";
import {
  useAddCartItem,
  useCart,
  useRemoveCartItem,
  useUpdateCartItem,
} from "@/hooks/fetch-hooks/use-cart";
import {
  useStoreDetail,
  useStoreProducts,
} from "@/hooks/fetch-hooks/use-catalog";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { chunkItems, useResponsive } from "@/hooks/use-responsive";
import { useSelectedAddress } from "@/hooks/use-selected-address";
import { useTheme } from "@/hooks/use-theme";
import { API_BASE_URL } from "@/services/api/client";
import { useAppStore } from "@/stores/app-store";
import { showToast } from "@/stores/feedback-store";
import type { CatalogProduct, CatalogVariant } from "@/types/api";
import { getArabicErrorMessage } from "@/utils/api-errors";
import {
  formatPricePiasters,
  formatProductsCount,
  resolveImageUrl,
} from "@/utils/formatters";
import {
  getDiscountEndsSoonLabel,
  getProductDiscountLabel,
} from "@/utils/product-discount";
import {
  getStoreOfferLabel,
  getStoreRatingDisplay,
  getStoreScheduleLabel,
} from "@/utils/store-card";
import {
  getSingleVariantSubtitle,
  getStartingVariant,
  joinMetaParts,
} from "@/utils/variant-label";

interface ProductSection {
  key: string;
  title: string;
  items: CatalogProduct[];
}

function itemCanBuy(product: CatalogProduct, variant: CatalogVariant): boolean {
  return product.isAvailable && variant.isAvailable;
}

export default function StoreScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const storeId = Number(id);
  const { push } = useRouter();
  const { colors, layout, radius, spacing } = useTheme();
  const { horizontalPadding, isTablet, productColumns } = useResponsive();
  const [calendar] = useCalendars();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const { isAuthenticated, selectedAddressId } = useAuth();

  const guestCartItems = useAppStore((s) => s.guestCartItems);
  const addGuestCartItem = useAppStore((s) => s.addGuestCartItem);
  const updateGuestCartItemQty = useAppStore((s) => s.updateGuestCartItemQty);
  const removeGuestCartItem = useAppStore((s) => s.removeGuestCartItem);

  const { data: cartData, error: cartError } = useCart(selectedAddressId);
  const { mutateAsync: addServerCartItem } = useAddCartItem();
  const { mutateAsync: updateServerCartItem } = useUpdateCartItem();
  const { mutateAsync: removeServerCartItem } = useRemoveCartItem();

  const [subCategoryId, setSubCategoryId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const { selectedAddress } = useSelectedAddress();

  const storeCoords = useMemo(
    () =>
      selectedAddress
        ? { lat: selectedAddress.lat, lng: selectedAddress.lng }
        : undefined,
    [selectedAddress],
  );

  const {
    data: detailData,
    isLoading: loadingDetail,
    error: detailError,
    refetch: refetchDetail,
  } = useStoreDetail(storeId, storeCoords);
  const {
    data: productsData,
    isLoading: loadingProducts,
    error: productsError,
    refetch: refetchProducts,
  } = useStoreProducts(storeId, {
    subCategoryId,
    search: debouncedSearch,
    lat: selectedAddress?.lat,
    lng: selectedAddress?.lng,
  });

  const store = detailData?.store;
  const subCategories = useMemo(
    () =>
      [...(productsData?.subCategories ?? [])]
        .filter((s) => s.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [productsData?.subCategories],
  );
  const products = useMemo(
    () => productsData?.products ?? [],
    [productsData?.products],
  );

  const sections = useMemo<ProductSection[]>(() => {
    if (products.length === 0) return [];

    if (subCategoryId !== null) {
      const selected = subCategories.find((s) => s.id === subCategoryId);
      return [
        {
          key: String(subCategoryId),
          title: selected?.name ?? "",
          items: products,
        },
      ];
    }

    if (subCategories.length === 0) {
      return [{ key: "all", title: "", items: products }];
    }

    const bySub = new Map<number | null, CatalogProduct[]>();
    for (const product of products) {
      const key = product.subCategoryId ?? null;
      const list = bySub.get(key) ?? [];
      list.push(product);
      bySub.set(key, list);
    }

    const grouped: ProductSection[] = [];
    for (const sub of subCategories) {
      const list = bySub.get(sub.id);
      if (list && list.length > 0) {
        grouped.push({ key: String(sub.id), title: sub.name, items: list });
        bySub.delete(sub.id);
      }
    }

    const leftovers: CatalogProduct[] = [];
    for (const list of bySub.values()) {
      leftovers.push(...list);
    }
    if (leftovers.length > 0) {
      grouped.push({
        key: "other",
        title: APP_STRINGS.store.otherProductsSection,
        items: leftovers,
      });
    }

    return grouped;
  }, [products, subCategories, subCategoryId]);

  const cartVariantMap = useMemo(() => {
    const map = new Map<number, { quantity: number; cartItemId?: number }>();
    if (isAuthenticated) {
      for (const group of cartData?.cart.stores ?? []) {
        for (const item of group.items) {
          map.set(item.variantId, {
            quantity: item.quantity,
            cartItemId: item.cartItemId,
          });
        }
      }
    } else {
      for (const item of guestCartItems) {
        map.set(item.variantId, { quantity: item.quantity });
      }
    }
    return map;
  }, [isAuthenticated, cartData, guestCartItems]);

  const cartSummary = useMemo(() => {
    if (isAuthenticated) {
      const stores = cartData?.cart.stores ?? [];
      let totalQuantity = 0;
      for (const group of stores) {
        for (const item of group.items) {
          totalQuantity += item.quantity;
        }
      }
      return {
        totalQuantity,
        totalPiasters: cartData?.cart.subtotalPiasters ?? 0,
      };
    }

    let totalQuantity = 0;
    let totalPiasters = 0;
    for (const item of guestCartItems) {
      totalQuantity += item.quantity;
      totalPiasters += item.finalUnitPricePiasters * item.quantity;
    }
    return { totalQuantity, totalPiasters };
  }, [isAuthenticated, cartData, guestCartItems]);

  const hasCartItems = cartSummary.totalQuantity > 0;
  const footerBottomPadding = Math.max(insets.bottom, spacing.md);
  const footerHeight = 1 + spacing.md + 52 + footerBottomPadding;
  const isBarReady =
    !loadingDetail &&
    (!isAuthenticated || cartData !== undefined || Boolean(cartError));

  const barProgress = useSharedValue(0);
  const hasInitializedBarRef = useRef(false);

  useEffect(() => {
    if (!isBarReady) return;

    if (!hasInitializedBarRef.current) {
      hasInitializedBarRef.current = true;
      barProgress.value = hasCartItems ? 1 : 0;
      return;
    }

    if (reducedMotion) {
      barProgress.value = hasCartItems ? 1 : 0;
      return;
    }

    barProgress.value = withTiming(hasCartItems ? 1 : 0, {
      duration: hasCartItems ? 260 : 200,
      easing: hasCartItems
        ? Easing.out(Easing.cubic)
        : Easing.inOut(Easing.cubic),
    });
  }, [isBarReady, hasCartItems, reducedMotion, barProgress]);

  useEffect(() => {
    return () => {
      cancelAnimation(barProgress);
    };
  }, [barProgress]);

  const barOuterAnimatedStyle = useAnimatedStyle(() => ({
    height: interpolate(barProgress.value, [0, 1], [0, footerHeight]),
    opacity: interpolate(barProgress.value, [0, 0.35, 1], [0, 0.65, 1]),
  }));

  const barInnerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(barProgress.value, [0, 1], [16, 0]) },
    ],
  }));

  const handleQuickAdd = async (
    product: CatalogProduct,
    variant: CatalogVariant,
  ) => {
    if (!itemCanBuy(product, variant)) return;

    if (!isAuthenticated) {
      const storeSummary = productsData?.store ?? store;
      const result = await addGuestCartItem({
        variantId: variant.id,
        productId: product.id,
        productName: product.name,
        variantLabel: variant.label,
        variantCount: product.variants.length,
        unitType: variant.unitType,
        storeId: storeSummary?.id ?? storeId,
        storeName: storeSummary?.name ?? "",
        isStoreOpen: storeSummary?.isOpen ?? true,
        unitPricePiasters: variant.pricePiasters ?? 0,
        finalUnitPricePiasters: variant.finalPricePiasters ?? 0,
        imageUrl: product.images[0] ?? null,
        quantity: 1,
        notes: null,
        maxQtyPerOrder: product.maxQtyPerOrder,
      });
      if (!result.ok && result.errorCode) {
        showToast({
          message:
            result.errorCode === "MAX_STORES_EXCEEDED"
              ? APP_STRINGS.cart.maxStoresExceeded
              : APP_STRINGS.cart.maxQtyExceeded,
          tone: "warning",
        });
      }
      return;
    }

    try {
      await addServerCartItem({ variantId: variant.id, quantity: 1 });
    } catch (err) {
      showToast({
        message: getArabicErrorMessage(err),
        tone: "danger",
      });
    }
  };

  const handleQuickDelta = async (
    product: CatalogProduct,
    variant: CatalogVariant,
    delta: number,
  ) => {
    const entry = cartVariantMap.get(variant.id);
    if (!entry) return;
    const nextQty = entry.quantity + delta;
    const maxQty = product.maxQtyPerOrder ?? 99;
    if (nextQty > maxQty) {
      showToast({
        message: APP_STRINGS.cart.maxQtyExceeded,
        tone: "warning",
      });
      return;
    }

    if (!isAuthenticated) {
      if (nextQty <= 0) {
        await removeGuestCartItem(variant.id);
      } else {
        await updateGuestCartItemQty(variant.id, nextQty);
      }
      return;
    }

    if (!entry.cartItemId) return;
    try {
      if (nextQty <= 0) {
        await removeServerCartItem(entry.cartItemId);
      } else {
        await updateServerCartItem({
          cartItemId: entry.cartItemId,
          quantity: nextQty,
        });
      }
    } catch (err) {
      showToast({
        message: getArabicErrorMessage(err),
        tone: "danger",
      });
    }
  };

  if (loadingDetail && !store) {
    return (
      <ThemedView style={styles.flex}>
        <LoadingState />
      </ThemedView>
    );
  }

  if (detailError && !store) {
    return (
      <ThemedView style={styles.flex}>
        <ErrorState
          message={getArabicErrorMessage(detailError)}
          onRetry={refetchDetail}
        />
      </ThemedView>
    );
  }

  const heroImage =
    resolveImageUrl(store?.coverUrl, API_BASE_URL) ??
    resolveImageUrl(store?.logoUrl, API_BASE_URL);

  const renderProductCard = (item: CatalogProduct) => {
    const firstImg = resolveImageUrl(item.images[0], API_BASE_URL);
    const hasMultipleVariants = item.variants.length > 1;
    const liveVariant = getStartingVariant(item.variants);
    const discountLabel = liveVariant
      ? getProductDiscountLabel(liveVariant)
      : null;
    const hasDiscount = Boolean(discountLabel);
    const discountEndsLabel =
      liveVariant && discountLabel
        ? getDiscountEndsSoonLabel(liveVariant.discountEndsAt)
        : null;
    const cartEntry =
      !hasMultipleVariants && liveVariant
        ? cartVariantMap.get(liveVariant.id)
        : undefined;
    const variantSubtitle = hasMultipleVariants
      ? APP_STRINGS.store.multipleOptions
      : getSingleVariantSubtitle(liveVariant?.label, item.name);
    const subtitleParts = joinMetaParts(variantSubtitle, item.description);

    return (
      <Pressable
        key={item.id}
        style={styles.flex}
        onPress={() => push(`/product/${item.id}`)}
      >
        <Card
          elevated
          padding="md"
          style={[styles.productCard, { gap: spacing.sm }]}
        >
          <View
            style={[
              styles.productImgBox,
              {
                backgroundColor: colors.surface.sunken,
                borderRadius: radius.md,
              },
            ]}
          >
            {firstImg ? (
              <Image
                source={{ uri: firstImg }}
                style={styles.fullImg}
                contentFit="cover"
                transition={150}
              />
            ) : (
              <Ionicons
                name="basket-outline"
                size={28}
                color={colors.text.muted}
              />
            )}
            {!item.isAvailable ? (
              <View
                style={[
                  styles.unavailOverlay,
                  { top: spacing.xs, start: spacing.xs },
                ]}
              >
                <Badge
                  label={APP_STRINGS.store.unavailableBadge}
                  tone="danger"
                />
              </View>
            ) : discountLabel ? (
              <View
                style={[
                  styles.unavailOverlay,
                  { top: spacing.xs, start: spacing.xs },
                ]}
              >
                <Badge label={discountLabel} tone="secondary" />
              </View>
            ) : null}
          </View>

          <View style={{ gap: spacing.xxs }}>
            <ThemedText variant="label" numberOfLines={1}>
              {item.name}
            </ThemedText>
            {subtitleParts ? (
              <ThemedText variant="small" color="muted" numberOfLines={1}>
                {subtitleParts}
              </ThemedText>
            ) : null}
            {discountEndsLabel ? (
              <ThemedText variant="small" color="danger" numberOfLines={1}>
                {discountEndsLabel}
              </ThemedText>
            ) : null}
            {item.maxQtyPerOrder ? (
              <ThemedText variant="small" color="muted" numberOfLines={1}>
                {`${APP_STRINGS.product.maxQtyHint} ${item.maxQtyPerOrder}`}
              </ThemedText>
            ) : null}
          </View>

          {liveVariant ? (
            <View style={styles.productFooter}>
              <View style={styles.priceGroup}>
                {hasMultipleVariants ? (
                  <ThemedText variant="small" color="muted">
                    {APP_STRINGS.search.startsFrom}
                  </ThemedText>
                ) : null}
                <PriceTag
                  pricePiasters={liveVariant.finalPricePiasters}
                  originalPricePiasters={
                    hasDiscount ? liveVariant.pricePiasters : null
                  }
                  layout="row"
                />
              </View>

              {itemCanBuy(item, liveVariant) ? (
                hasMultipleVariants ? (
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      push(`/product/${item.id}`);
                    }}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={APP_STRINGS.store.multipleOptions}
                    style={[
                      styles.plusBtn,
                      {
                        backgroundColor: colors.brand.primarySoft,
                        borderRadius: radius.full,
                      },
                    ]}
                  >
                    <Ionicons
                      name="chevron-back"
                      size={18}
                      color={colors.brand.primary}
                    />
                  </Pressable>
                ) : cartEntry && cartEntry.quantity > 0 ? (
                  <QuantityStepper
                    quantity={cartEntry.quantity}
                    size="sm"
                    plusVariant="primary"
                    stopPropagation
                    onDecrement={() =>
                      void handleQuickDelta(item, liveVariant, -1)
                    }
                    onIncrement={() =>
                      void handleQuickDelta(item, liveVariant, 1)
                    }
                  />
                ) : (
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      void handleQuickAdd(item, liveVariant);
                    }}
                    hitSlop={6}
                    style={[
                      styles.plusBtn,
                      {
                        backgroundColor: colors.brand.primarySoft,
                        borderRadius: radius.full,
                      },
                    ]}
                  >
                    <Ionicons
                      name="add"
                      size={20}
                      color={colors.brand.primary}
                    />
                  </Pressable>
                )
              ) : null}
            </View>
          ) : null}
        </Card>
      </Pressable>
    );
  };

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen
        options={{ title: store?.name ?? APP_STRINGS.home.allStoresTitle }}
      />

      <ScrollView
        style={styles.flex}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom:
            cartSummary.totalQuantity > 0 ? spacing.xl : spacing.xxxl,
        }}
      >
        {/* Hero Cover Banner */}
        <View
          style={[
            styles.heroBox,
            {
              height: isTablet ? 240 : 170,
              backgroundColor: colors.surface.sunken,
            },
          ]}
        >
          {heroImage ? (
            <Image
              source={{ uri: heroImage }}
              style={styles.fullImg}
              contentFit="cover"
              transition={200}
            />
          ) : (
            <View style={styles.heroPlaceholder}>
              <Ionicons
                name="storefront-outline"
                size={44}
                color={colors.text.muted}
              />
            </View>
          )}
        </View>

        <ResponsiveContainer
          variant="wide"
          style={{ paddingHorizontal: horizontalPadding, gap: spacing.lg }}
        >
          {/* Overlapping Floating Store Info Card */}
          {store ? (
            <Card
              elevated
              padding="lg"
              style={[styles.floatingStoreCard, { gap: spacing.xs }]}
            >
              <View style={styles.rowBetween}>
                <ThemedText variant="h2" numberOfLines={1} style={styles.flex1}>
                  {store.name}
                </ThemedText>
                <Badge
                  label={
                    store.isOpen
                      ? APP_STRINGS.common.openNow
                      : APP_STRINGS.common.closedNow
                  }
                  tone={store.isOpen ? "success" : "neutral"}
                />
              </View>

              <ThemedText variant="caption" color="muted" numberOfLines={2}>
                {store.addressText?.trim()
                  ? `${store.categoryName} • ${store.addressText.trim()}`
                  : store.categoryName}
              </ThemedText>

              {(() => {
                const ratingDisplay = getStoreRatingDisplay(store);
                const scheduleLabel = getStoreScheduleLabel(
                  store,
                  calendar?.uses24hourClock,
                );
                const offerLabel = getStoreOfferLabel(store);
                const metaItems: React.ReactNode[] = [];

                if (ratingDisplay) {
                  metaItems.push(
                    <View
                      key="rating"
                      style={[styles.ratingRow, { gap: spacing.xxs }]}
                    >
                      <Ionicons
                        name="star"
                        size={15}
                        color={
                          store.isOpen
                            ? colors.status.success
                            : colors.text.muted
                        }
                      />
                      <ThemedText variant="label" color="secondary">
                        {ratingDisplay.text}
                      </ThemedText>
                    </View>,
                  );
                }

                if (scheduleLabel) {
                  metaItems.push(
                    <ThemedText key="schedule" variant="small" color="muted">
                      {scheduleLabel}
                    </ThemedText>,
                  );
                }

                if (offerLabel) {
                  metaItems.push(
                    <Badge key="offer" label={offerLabel} tone="secondary" />,
                  );
                }

                if (metaItems.length === 0) return null;

                return (
                  <View
                    style={[
                      styles.ratingRow,
                      {
                        gap: spacing.xs,
                        marginTop: spacing.xxs,
                        flexWrap: "wrap",
                      },
                    ]}
                  >
                    {metaItems.map((item, idx) => (
                      <React.Fragment key={idx}>
                        {idx > 0 ? (
                          <ThemedText variant="small" color="muted">
                            •
                          </ThemedText>
                        ) : null}
                        {item}
                      </React.Fragment>
                    ))}
                  </View>
                );
              })()}
            </Card>
          ) : null}

          {/* Search Inside Store Pill */}
          <SearchInput
            value={search}
            onChangeText={setSearch}
            placeholder={
              store
                ? `${APP_STRINGS.store.searchInsideStore} ${store.name}...`
                : APP_STRINGS.store.searchInsideStore
            }
          />

          {/* SubCategory Filter Chips */}
          {subCategories.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.sm }}
            >
              <FilterChip
                label={APP_STRINGS.store.subCategoriesAll}
                active={subCategoryId === null}
                onPress={() => setSubCategoryId(null)}
                inactiveTextColor="secondary"
                size="md"
              />
              {subCategories.map((sub) => {
                const active = subCategoryId === sub.id;
                return (
                  <FilterChip
                    key={sub.id}
                    label={sub.name}
                    active={active}
                    onPress={() => setSubCategoryId(active ? null : sub.id)}
                    inactiveTextColor="secondary"
                    size="md"
                  />
                );
              })}
            </ScrollView>
          ) : null}

          {/* Grouped Responsive Products Grid */}
          {loadingProducts && products.length === 0 ? (
            <LoadingState />
          ) : productsError && products.length === 0 ? (
            <ErrorState
              message={getArabicErrorMessage(productsError)}
              onRetry={refetchProducts}
            />
          ) : sections.length === 0 ? (
            <EmptyState
              icon="basket-outline"
              title={APP_STRINGS.store.emptyProducts}
            />
          ) : (
            <View style={{ gap: spacing.xl }}>
              {sections.map((section) => {
                const rows = chunkItems(section.items, productColumns);
                return (
                  <View key={section.key} style={{ gap: spacing.md }}>
                    {section.title ? (
                      <View style={styles.rowBetween}>
                        <ThemedText variant="title">{section.title}</ThemedText>
                        <ThemedText variant="small" color="muted">
                          {formatProductsCount(section.items.length)}
                        </ThemedText>
                      </View>
                    ) : null}

                    <View style={{ gap: spacing.md }}>
                      {rows.map((row, rowIndex) => (
                        <View
                          key={`${section.key}-row-${rowIndex}`}
                          style={[styles.gridRow, { gap: spacing.md }]}
                        >
                          {row.map((product) => renderProductCard(product))}
                          {Array.from({
                            length: productColumns - row.length,
                          }).map((_, i) => (
                            <View
                              key={`${section.key}-pad-${rowIndex}-${i}`}
                              style={styles.flex}
                            />
                          ))}
                        </View>
                      ))}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </ResponsiveContainer>
      </ScrollView>

      <Animated.View
        pointerEvents={hasCartItems ? "auto" : "none"}
        accessibilityElementsHidden={!hasCartItems}
        importantForAccessibility={
          hasCartItems ? "auto" : "no-hide-descendants"
        }
        style={[styles.bottomCartOuter, barOuterAnimatedStyle]}
      >
        <Animated.View
          style={[
            styles.bottomCartContainer,
            {
              height: footerHeight,
              backgroundColor: colors.surface.raised,
              borderTopColor: colors.border.subtle,
              paddingHorizontal: horizontalPadding,
              paddingTop: spacing.md,
              paddingBottom: footerBottomPadding,
            },
            barInnerAnimatedStyle,
          ]}
        >
          <Pressable
            disabled={!hasCartItems}
            onPress={() => push("/view-cart")}
            style={({ pressed }) => [
              styles.bottomCartBtn,
              {
                maxWidth: layout.maxReadingWidth,
                width: "100%",
                alignSelf: "center",
                backgroundColor: pressed
                  ? colors.brand.primaryPressed
                  : colors.brand.primary,
                borderRadius: radius.full,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.md,
              },
            ]}
          >
            <View style={[styles.rowBetween, { flex: 1 }]}>
              <View style={[styles.priceRow, { gap: spacing.sm }]}>
                <View
                  style={[
                    styles.cartCountPill,
                    {
                      backgroundColor: colors.brand.secondarySoft,
                      borderRadius: radius.full,
                    },
                  ]}
                >
                  <ThemedText variant="small" color="onSecondaryContainer">
                    {cartSummary.totalQuantity > 0
                      ? cartSummary.totalQuantity
                      : ""}
                  </ThemedText>
                </View>
                <ThemedText variant="subtitle" color="onPrimary">
                  عرض السلة
                </ThemedText>
              </View>
              <ThemedText variant="price" color="onPrimary">
                {formatPricePiasters(cartSummary.totalPiasters)}
              </ThemedText>
            </View>
          </Pressable>
        </Animated.View>
      </Animated.View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  flex1: {
    flex: 1,
  },
  heroBox: {
    width: "100%",
    height: 170,
    overflow: "hidden",
  },
  heroPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  floatingStoreCard: {
    marginTop: -28,
  },
  fullImg: {
    width: "100%",
    height: "100%",
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  gridRow: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  productCard: {
    flex: 1,
    justifyContent: "space-between",
  },
  productImgBox: {
    width: "100%",
    aspectRatio: 1.18,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderCurve: "continuous",
  },
  unavailOverlay: {
    position: "absolute",
  },
  productFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  priceGroup: {
    flex: 1,
    alignItems: "flex-start",
  },
  plusBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  bottomCartOuter: {
    overflow: "hidden",
  },
  bottomCartContainer: {
    borderTopWidth: 1,
  },
  bottomCartBtn: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 52,
    borderCurve: "continuous",
  },
  cartCountPill: {
    minWidth: 26,
    height: 26,
    paddingHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
  },
});
