import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useCalendars } from 'expo-localization';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { MediaThumb } from '@/components/ui/media-thumb';
import { NoticeBanner } from '@/components/ui/notice-banner';
import { PriceTag } from '@/components/ui/price-tag';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { ResponsiveContainer } from '@/components/ui/responsive-container';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS } from '@/constants/strings';
import { useAuth } from '@/contexts/auth-context';
import {
  useAddCartItem,
  useCart,
  useRemoveCartItem,
  useUpdateCartItem,
} from '@/hooks/fetch-hooks/use-cart';
import { useProductDetail } from '@/hooks/fetch-hooks/use-catalog';
import { useResponsive } from '@/hooks/use-responsive';
import { useSelectedAddress } from '@/hooks/use-selected-address';
import { useTheme } from '@/hooks/use-theme';
import { API_BASE_URL } from '@/services/api/client';
import { useAppStore } from '@/stores/app-store';
import { showToast } from '@/stores/feedback-store';
import { getArabicErrorMessage } from '@/utils/api-errors';
import { formatPricePiasters, resolveImageUrl } from '@/utils/formatters';
import { getDiscountEndsLabel, getProductDiscountLabel } from '@/utils/product-discount';
import { getStartingVariant, getVariantDisplayLabel } from '@/utils/variant-label';

const HERO_HEIGHT = 270;
const FOOTER_CONTROL_HEIGHT = 52;
const STEPPER_TARGET_WIDTH = 128;

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const productId = Number(id);
  const { push } = useRouter();
  const {
    width: screenWidth,
    height: screenHeight,
    horizontalPadding,
    isLandscape,
    isTablet,
    useTopNav,
  } = useResponsive();
  const useSplitLayout = useTopNav;
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const { colors, layout, radius, spacing } = useTheme();
  const [heroContainerWidth, setHeroContainerWidth] = useState(0);
  const heroScrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const activeImageIndexRef = useRef(0);
  const padLeft = Math.max(horizontalPadding, insets.left);
  const padRight = Math.max(horizontalPadding, insets.right);
  const estimatedHeroWidth = useSplitLayout
    ? Math.max(
        240,
        Math.round(
          ((Math.min(screenWidth, layout.maxContentWidth) -
            padLeft -
            padRight -
            spacing.xl) *
            5) /
            12
        )
      )
    : Math.min(screenWidth, layout.maxReadingWidth);
  const heroWidth = heroContainerWidth > 0 ? heroContainerWidth : estimatedHeroWidth;
  const heroHeight = useSplitLayout
    ? isLandscape
      ? Math.min(480, Math.max(300, Math.round(screenHeight * 0.56)))
      : Math.min(420, Math.max(320, Math.round(heroWidth * 1.15)))
    : isTablet
      ? 340
      : HERO_HEIGHT;
  const [calendar] = useCalendars();
  const { isAuthenticated } = useAuth();
  const { activeAddressId } = useSelectedAddress();

  const { data, isLoading, error, refetch } = useProductDetail(productId);
  const { data: cartData, error: cartError } = useCart(activeAddressId);
  const { mutateAsync: addToCart, isPending: isAdding } = useAddCartItem();
  const { mutate: updateCartItem, isPending: isUpdating } = useUpdateCartItem();
  const { mutate: removeCartItem, isPending: isRemoving } = useRemoveCartItem();

  const guestCartItems = useAppStore((s) => s.guestCartItems);
  const addGuestCartItem = useAppStore((s) => s.addGuestCartItem);
  const updateGuestCartItemQty = useAppStore((s) => s.updateGuestCartItemQty);
  const removeGuestCartItem = useAppStore((s) => s.removeGuestCartItem);

  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const product = data?.product;
  const store = data?.store;

  const selectedVariant = useMemo(() => {
    if (!product?.variants.length) return null;
    return (
      product.variants.find((v) => v.id === selectedVariantId) ??
      getStartingVariant(product.variants) ??
      null
    );
  }, [product, selectedVariantId]);

  const selectedVariantIdValue = selectedVariant?.id ?? null;

  let cartEntry: { quantity: number; cartItemId?: number } | null = null;
  if (selectedVariantIdValue !== null) {
    if (isAuthenticated) {
      for (const group of cartData?.cart.stores ?? []) {
        const match = group.items.find((item) => item.variantId === selectedVariantIdValue);
        if (match) {
          cartEntry = { quantity: match.quantity, cartItemId: match.cartItemId };
          break;
        }
      }
    } else {
      const guestMatch = guestCartItems.find((item) => item.variantId === selectedVariantIdValue);
      if (guestMatch) {
        cartEntry = { quantity: guestMatch.quantity };
      }
    }
  }

  const inCartQty = cartEntry?.quantity ?? 0;
  const isInCart = inCartQty > 0;
  const maxQty = product?.maxQtyPerOrder ?? 99;
  const isBusy = isAdding || isUpdating || isRemoving;
  const isDataReady =
    !isLoading &&
    Boolean(product && store) &&
    (!isAuthenticated || cartData !== undefined || Boolean(cartError));

  const revealProgress = useSharedValue(0);
  const hasInitializedRevealRef = useRef(false);

  useEffect(() => {
    if (!isDataReady) return;

    if (!hasInitializedRevealRef.current) {
      hasInitializedRevealRef.current = true;
      revealProgress.value = isInCart ? 1 : 0;
      return;
    }

    if (reducedMotion) {
      revealProgress.value = isInCart ? 1 : 0;
      return;
    }

    revealProgress.value = withTiming(isInCart ? 1 : 0, {
      duration: isInCart ? 280 : 220,
      easing: isInCart ? Easing.out(Easing.cubic) : Easing.inOut(Easing.cubic),
    });
  }, [isDataReady, isInCart, reducedMotion, revealProgress]);

  useEffect(() => {
    return () => {
      cancelAnimation(revealProgress);
    };
  }, [revealProgress]);

  const stepperOuterAnimatedStyle = useAnimatedStyle(() => ({
    width: interpolate(revealProgress.value, [0, 1], [0, STEPPER_TARGET_WIDTH]),
    marginEnd: interpolate(revealProgress.value, [0, 1], [0, spacing.md]),
    opacity: interpolate(revealProgress.value, [0, 0.35, 1], [0, 0.55, 1]),
  }));

  const stepperInnerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(revealProgress.value, [0, 1], [14, 0]) },
      { scale: interpolate(revealProgress.value, [0, 1], [0.92, 1]) },
    ],
  }));

  const handleHeroScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const nextIndex = Math.round(offsetX / Math.max(1, heroWidth));
    if (nextIndex !== activeImageIndexRef.current) {
      activeImageIndexRef.current = nextIndex;
      setActiveImageIndex(nextIndex);
    }
  };

  useEffect(() => {
    activeImageIndexRef.current = activeImageIndex;
  }, [activeImageIndex]);

  useEffect(() => {
    if (!heroScrollRef.current) return;
    heroScrollRef.current.scrollTo({
      x: activeImageIndexRef.current * heroWidth,
      animated: false,
    });
  }, [heroWidth]);

  const handleApiError = (err: unknown) => {
    const msg = getArabicErrorMessage(err);
    setSubmitError(msg);
    showToast({ message: msg, tone: 'danger' });
  };

  const handleAddToCart = async () => {
    if (!selectedVariant || !selectedVariant.isAvailable || !product || !store) return;
    setSubmitError(null);

    if (!isAuthenticated) {
      const result = await addGuestCartItem({
        variantId: selectedVariant.id,
        productId: product.id,
        productName: product.name,
        variantLabel: selectedVariant.label,
        variantCount: product.variants.length,
        unitType: selectedVariant.unitType,
        storeId: store.id,
        storeName: store.name,
        isStoreOpen: store.isOpen,
        unitPricePiasters: selectedVariant.pricePiasters ?? 0,
        finalUnitPricePiasters: selectedVariant.finalPricePiasters ?? 0,
        imageUrl: product.images[0] ?? null,
        quantity: 1,
        notes: null,
        maxQtyPerOrder: product.maxQtyPerOrder,
      });

      if (!result.ok && result.errorCode) {
        const msg =
          result.errorCode === 'MAX_STORES_EXCEEDED'
            ? APP_STRINGS.cart.maxStoresExceeded
            : APP_STRINGS.cart.maxQtyExceeded;
        setSubmitError(msg);
        showToast({ message: msg, tone: 'warning' });
        return;
      }

      showToast({
        message: APP_STRINGS.product.addedSuccess,
        tone: 'success',
        action: {
          label: APP_STRINGS.product.viewCart,
          onPress: () => push('/view-cart'),
        },
      });
      return;
    }

    try {
      await addToCart({
        variantId: selectedVariant.id,
        quantity: 1,
      });
      showToast({
        message: APP_STRINGS.product.addedSuccess,
        tone: 'success',
        action: {
          label: APP_STRINGS.product.viewCart,
          onPress: () => push('/view-cart'),
        },
      });
    } catch (err) {
      handleApiError(err);
    }
  };

  const handleIncrement = () => {
    if (!selectedVariant || !cartEntry) return;
    setSubmitError(null);

    if (cartEntry.quantity >= maxQty) {
      showToast({
        message: `${APP_STRINGS.product.maxQtyHint} ${maxQty}`,
        tone: 'warning',
      });
      return;
    }

    if (!isAuthenticated) {
      void updateGuestCartItemQty(selectedVariant.id, cartEntry.quantity + 1);
      return;
    }

    if (cartEntry.cartItemId !== undefined) {
      updateCartItem(
        { cartItemId: cartEntry.cartItemId, quantity: cartEntry.quantity + 1 },
        { onError: handleApiError }
      );
    }
  };

  const handleDecrementOrRemove = () => {
    if (!selectedVariant || !cartEntry) return;
    setSubmitError(null);

    if (!isAuthenticated) {
      if (cartEntry.quantity <= 1) {
        void removeGuestCartItem(selectedVariant.id);
      } else {
        void updateGuestCartItemQty(selectedVariant.id, cartEntry.quantity - 1);
      }
      return;
    }

    if (cartEntry.cartItemId !== undefined) {
      if (cartEntry.quantity <= 1) {
        removeCartItem(cartEntry.cartItemId, { onError: handleApiError });
      } else {
        updateCartItem(
          { cartItemId: cartEntry.cartItemId, quantity: cartEntry.quantity - 1 },
          { onError: handleApiError }
        );
      }
    }
  };

  if (isLoading) {
    return (
      <ThemedView style={styles.flex}>
        <Stack.Screen options={{ title: APP_STRINGS.product.detailsTitle }} />
        <LoadingState />
      </ThemedView>
    );
  }

  if (error || !product || !store) {
    return (
      <ThemedView style={styles.flex}>
        <Stack.Screen options={{ title: APP_STRINGS.product.detailsTitle }} />
        <ErrorState message={getArabicErrorMessage(error)} onRetry={refetch} />
      </ThemedView>
    );
  }

  const canBuy = product.isAvailable && Boolean(selectedVariant?.isAvailable);
  const resolvedImages = product.images
    .map((raw) => resolveImageUrl(raw, API_BASE_URL))
    .filter((uri): uri is string => Boolean(uri));
  const selectedDiscountLabel = selectedVariant
    ? getProductDiscountLabel(selectedVariant)
    : null;
  const selectedDiscounted = Boolean(selectedDiscountLabel);
  const selectedDiscountEndsLabel =
    selectedVariant && selectedDiscountLabel
      ? getDiscountEndsLabel(selectedVariant.discountEndsAt, calendar?.uses24hourClock)
      : null;
  const ctaPricePiasters =
    selectedVariant && selectedVariant.finalPricePiasters !== null
      ? selectedVariant.finalPricePiasters * (isInCart ? inCartQty : 1)
      : null;
  const productSubtitle = selectedVariant
    ? getVariantDisplayLabel(
        selectedVariant.label,
        product.name,
        product.variants.length
      )
    : null;

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen options={{ title: APP_STRINGS.product.detailsTitle }} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: useSplitLayout ? spacing.xl : 0,
          paddingBottom: spacing.xxl,
        }}>
        <ResponsiveContainer
          variant={useSplitLayout ? 'wide' : 'reading'}
          style={
            useSplitLayout
              ? [
                  styles.tabletSplitRow,
                  {
                    paddingLeft: padLeft,
                    paddingRight: padRight,
                    gap: spacing.xl,
                  },
                ]
              : undefined
          }>
        {/* Hero Image */}
        <View
          onLayout={(e) => {
            const nextWidth = e.nativeEvent.layout.width;
            if (nextWidth > 0 && Math.abs(nextWidth - heroContainerWidth) > 1) {
              setHeroContainerWidth(nextWidth);
            }
          }}
          style={[
            styles.heroWrap,
            useSplitLayout ? styles.heroTabletCol : null,
            useSplitLayout
              ? {
                  borderRadius: radius.xl,
                  overflow: 'hidden',
                  backgroundColor: colors.surface.sunken,
                  borderWidth: 1,
                  borderColor: colors.border.default,
                }
              : null,
          ]}>
          {resolvedImages.length > 0 ? (
            <View style={styles.ltrCarousel}>
              <ScrollView
                ref={heroScrollRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={handleHeroScroll}
                style={{ backgroundColor: colors.surface.sunken, height: heroHeight }}>
                {resolvedImages.map((uri, index) => (
                  <Image
                    key={`${uri}-${index}`}
                    source={{ uri }}
                    style={{ width: heroWidth, height: heroHeight }}
                    contentFit="cover"
                    transition={150}
                  />
                ))}
              </ScrollView>
            </View>
          ) : (
            <MediaThumb
              url={null}
              borderRadius={useSplitLayout ? radius.xl : 0}
              fallbackIcon="basket-outline"
              fallbackIconSize={52}
              style={{ height: heroHeight }}
            />
          )}

          {selectedDiscountLabel ? (
            <View style={[styles.heroDiscountOverlay, { top: spacing.md, start: spacing.lg }]}>
              <Badge label={selectedDiscountLabel} tone="secondary" />
            </View>
          ) : null}

          {resolvedImages.length > 1 ? (
            <View
              style={[
                styles.dotsRow,
                { bottom: useSplitLayout ? spacing.md : 38, gap: spacing.xs },
              ]}>
              {resolvedImages.map((_, idx) => {
                const active = idx === activeImageIndex;
                return (
                  <View
                    key={`dot-${idx}`}
                    style={[
                      styles.dot,
                      {
                        width: active ? 18 : 6,
                        backgroundColor: active
                          ? colors.brand.secondarySoft
                          : colors.surface.raised,
                        opacity: active ? 1 : 0.75,
                        borderRadius: radius.full,
                      },
                    ]}
                  />
                );
              })}
            </View>
          ) : null}
        </View>

        <View
          style={[
            useSplitLayout ? styles.detailsTabletCol : null,
            {
              paddingLeft: useSplitLayout ? 0 : padLeft,
              paddingRight: useSplitLayout ? 0 : padRight,
              marginTop: useSplitLayout ? 0 : -28,
              gap: spacing.lg,
            },
          ]}>
          {/* Overlapping Product & Store Card */}
          <Card
            elevated
            padding={useSplitLayout ? 'lg' : 'md'}
            style={{ borderRadius: radius.xl, gap: spacing.sm }}>
            <View style={[styles.rowBetween, { gap: spacing.sm }]}>
              <Pressable
                onPress={() => push(`/store/${store.id}`)}
                style={[
                  styles.storePill,
                  {
                    backgroundColor: colors.surface.subtle,
                    borderColor: colors.border.default,
                    borderRadius: radius.full,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.xs,
                    gap: spacing.xs,
                  },
                ]}>
                <Ionicons name="storefront-outline" size={14} color={colors.brand.primary} />
                <ThemedText variant="small" color="secondary" numberOfLines={1}>
                  {store.name}
                </ThemedText>
              </Pressable>

              <View style={[styles.metaRow, { gap: spacing.xs }]}>
                {store.estimatedDeliveryMinutes > 0 ? (
                  <Badge
                    label={`${store.estimatedDeliveryMinutes} ${APP_STRINGS.home.shortMinutesUnit}`}
                    tone="info"
                  />
                ) : null}
                <Badge
                  label={
                    store.isOpen ? APP_STRINGS.home.openShort : APP_STRINGS.home.closedCurrently
                  }
                  tone={store.isOpen ? 'success' : 'neutral'}
                />
              </View>
            </View>

            <View style={[styles.infoMainRow, { gap: spacing.md }]}>
              <View style={[styles.flex, { gap: spacing.xxs }]}>
                <ThemedText variant="h2">{product.name}</ThemedText>
                {productSubtitle ? (
                  <ThemedText variant="caption" color="muted">
                    {productSubtitle}
                  </ThemedText>
                ) : null}
              </View>

              {selectedVariant ? (
                <PriceTag
                  pricePiasters={selectedVariant.finalPricePiasters}
                  originalPricePiasters={
                    selectedDiscounted ? selectedVariant.pricePiasters : null
                  }
                  layout="row"
                  variant="h2"
                  align="end"
                />
              ) : null}
            </View>

            {selectedDiscountEndsLabel ? (
              <ThemedText variant="small" color="danger">
                {selectedDiscountEndsLabel}
              </ThemedText>
            ) : null}

            {!product.isAvailable ? (
              <Badge label={APP_STRINGS.product.unavailableProduct} tone="danger" />
            ) : null}
          </Card>

          {/* Variants Card (only shown when more than one variant exists) */}
          {product.variants.length > 1 ? (
            <Card
              elevated
              padding="md"
              style={{ borderRadius: radius.md, gap: spacing.sm }}>
              <ThemedText variant="subtitle">{APP_STRINGS.product.variantsTitle}</ThemedText>
              <View style={[styles.variantsWrap, { gap: spacing.sm }]}>
                {product.variants.map((variant) => {
                  const selected = variant.id === selectedVariant?.id;
                  return (
                    <Pressable
                      key={variant.id}
                      disabled={!variant.isAvailable}
                      onPress={() => setSelectedVariantId(variant.id)}
                      accessibilityRole="button"
                      accessibilityState={{
                        selected,
                        disabled: !variant.isAvailable,
                      }}
                      style={[
                        styles.variantChip,
                        {
                          backgroundColor: selected
                            ? colors.brand.primary
                            : colors.surface.subtle,
                          borderColor: selected
                            ? colors.brand.primary
                            : colors.border.default,
                          borderRadius: radius.full,
                          paddingHorizontal: spacing.md,
                          paddingVertical: spacing.sm,
                          opacity: variant.isAvailable ? 1 : 0.45,
                        },
                      ]}>
                      <ThemedText
                        variant="small"
                        color={selected ? 'onPrimary' : 'secondary'}
                        style={[
                          styles.tabularText,
                          !variant.isAvailable ? styles.strikethrough : undefined,
                        ]}>
                        {`${variant.label} (${formatPricePiasters(variant.finalPricePiasters)})`}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>
            </Card>
          ) : null}

          {/* About Product Card */}
          {product.description || product.maxQtyPerOrder ? (
            <Card
              elevated
              padding="md"
              style={{ borderRadius: radius.md, gap: spacing.sm }}>
              <ThemedText variant="subtitle">
                {APP_STRINGS.product.aboutProductTitle}
              </ThemedText>

              {product.description ? (
                <ThemedText variant="body" color="secondary">
                  {product.description}
                </ThemedText>
              ) : null}

              {product.maxQtyPerOrder ? (
                <View
                  style={[
                    styles.metaDivider,
                    {
                      borderTopColor: colors.border.subtle,
                      paddingTop: spacing.sm,
                      marginTop: spacing.xxs,
                    },
                  ]}>
                  <ThemedText variant="small" color="muted">
                    {`${APP_STRINGS.product.maxQtyHint} ${product.maxQtyPerOrder}`}
                  </ThemedText>
                </View>
              ) : null}
            </Card>
          ) : null}

          {submitError ? <NoticeBanner tone="danger" message={submitError} /> : null}
        </View>
        </ResponsiveContainer>
      </ScrollView>

      {/* Bottom Sticky Cart Bar */}
      <View
        style={[
          styles.footer,
          {
            backgroundColor: colors.surface.raised,
            borderTopColor: colors.border.subtle,
            paddingLeft: padLeft,
            paddingRight: padRight,
            paddingTop: spacing.md,
            paddingBottom: Math.max(insets.bottom, spacing.md),
          },
        ]}>
        <ResponsiveContainer variant={useSplitLayout ? 'wide' : 'reading'}>
        <View style={styles.footerRow}>
          <Animated.View
            pointerEvents={isInCart ? 'auto' : 'none'}
            accessibilityElementsHidden={!isInCart}
            importantForAccessibility={isInCart ? 'auto' : 'no-hide-descendants'}
            style={[styles.stepperOuter, stepperOuterAnimatedStyle]}>
            <Animated.View
              style={[
                styles.stepperPill,
                {
                  width: STEPPER_TARGET_WIDTH,
                  backgroundColor: colors.surface.raised,
                  borderColor: colors.border.default,
                  borderRadius: radius.full,
                  paddingHorizontal: spacing.sm,
                },
                stepperInnerAnimatedStyle,
              ]}>
              <QuantityStepper
                quantity={inCartQty > 0 ? inCartQty : 1}
                showTrashAtMin
                plusVariant="neutral"
                size="md"
                disabled={isBusy || !isInCart}
                onDecrement={handleDecrementOrRemove}
                onIncrement={handleIncrement}
              />
            </Animated.View>
          </Animated.View>

          <View style={styles.flex}>
            <Button
              title={
                ctaPricePiasters !== null
                  ? `${isInCart ? APP_STRINGS.product.viewCart : APP_STRINGS.product.addToCart} • ${formatPricePiasters(ctaPricePiasters)}`
                  : isInCart
                    ? APP_STRINGS.product.viewCart
                    : APP_STRINGS.product.addToCart
              }
              disabled={!isInCart && !canBuy}
              loading={isAdding}
              fullWidth
              size="lg"
              leftIcon={
                <Ionicons name="basket-outline" size={20} color={colors.brand.onPrimary} />
              }
              onPress={isInCart ? () => push('/view-cart') : () => void handleAddToCart()}
            />
          </View>
        </View>
        </ResponsiveContainer>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  heroWrap: {
    position: 'relative',
  },
  ltrCarousel: {
    direction: 'ltr',
  },
  tabletSplitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  heroTabletCol: {
    flex: 5,
    minWidth: 0,
  },
  detailsTabletCol: {
    flex: 7,
    minWidth: 0,
  },
  dotsRow: {
    position: 'absolute',
    start: 0,
    end: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    height: 6,
  },
  heroDiscountOverlay: {
    position: 'absolute',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  discountMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  storePill: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    borderWidth: 1,
    borderCurve: 'continuous',
  },
  infoMainRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  metaDivider: {
    borderTopWidth: 1,
  },
  variantsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  variantChip: {
    borderWidth: 1,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabularText: {
    fontVariant: ['tabular-nums'],
  },
  strikethrough: {
    textDecorationLine: 'line-through',
  },
  footer: {
    borderTopWidth: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepperOuter: {
    overflow: 'hidden',
  },
  stepperPill: {
    minHeight: FOOTER_CONTROL_HEIGHT,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
});
