import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useRouter } from 'expo-router';
import React, { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppTopHeader } from '@/components/domain/app-top-header';
import { CartItemCard } from '@/components/domain/cart-item-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { NoticeBanner } from '@/components/ui/notice-banner';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { SummaryRow } from '@/components/ui/summary-row';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS } from '@/constants/strings';
import { useAuth } from '@/contexts/auth-context';
import {
  useCart,
  useClearCart,
  useRemoveCartItem,
  useUpdateCartItem,
} from '@/hooks/fetch-hooks/use-cart';
import { useDeliveryAreas } from '@/hooks/fetch-hooks/use-catalog';
import { useAddresses } from '@/hooks/fetch-hooks/use-customer';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/stores/app-store';
import { showDialog, showToast } from '@/stores/feedback-store';
import { getArabicErrorMessage } from '@/utils/api-errors';
import { formatPricePiasters, formatProductsCount } from '@/utils/formatters';

function CodPaymentCard() {
  const { colors, spacing } = useTheme();
  return (
    <Card elevated padding="md" style={[styles.rowBetween, { gap: spacing.sm }]}>
      <View style={[styles.inlineRow, { gap: spacing.sm }]}>
        <Ionicons name="cash-outline" size={22} color={colors.status.success} />
        <ThemedText variant="subtitle">{APP_STRINGS.cart.codOnlyLabel}</ThemedText>
      </View>
      <Badge label={APP_STRINGS.cart.codOnlyBadge} tone="success" />
    </Card>
  );
}

export function CartView({ isTab = false }: { isTab?: boolean }) {
  const { push } = useRouter();
  const { colors, layout, radius, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const footerBottomPadding = isTab
    ? insets.bottom + layout.bottomTabInset + spacing.xs
    : Math.max(insets.bottom, spacing.md);

  const { isAuthenticated, selectedAreaId, selectedAddressId, setSelectedAddressId } = useAuth();

  const guestCartItems = useAppStore((s) => s.guestCartItems);
  const updateGuestCartItemQty = useAppStore((s) => s.updateGuestCartItemQty);
  const removeGuestCartItem = useAppStore((s) => s.removeGuestCartItem);

  const { data: areasData } = useDeliveryAreas();
  const { data: addressesData } = useAddresses();
  const addresses = useMemo(() => addressesData?.addresses ?? [], [addressesData?.addresses]);

  useEffect(() => {
    if (!isAuthenticated || addresses.length === 0) return;
    if (!selectedAddressId || !addresses.some((a) => a.id === selectedAddressId)) {
      const def = addresses.find((a) => a.isDefault) ?? addresses[0];
      if (def) void setSelectedAddressId(def.id);
    }
  }, [isAuthenticated, addresses, selectedAddressId, setSelectedAddressId]);

  const { data, isLoading, error, refetch } = useCart(selectedAddressId);
  const { mutate: updateItem } = useUpdateCartItem();
  const { mutate: removeItem } = useRemoveCartItem();
  const { mutate: clearCart, isPending: isClearing } = useClearCart();

  const selectedAddress = useMemo(
    () => addresses.find((a) => a.id === selectedAddressId) ?? null,
    [addresses, selectedAddressId]
  );

  const selectedArea = useMemo(
    () => areasData?.areas.find((a) => a.id === selectedAreaId) ?? null,
    [areasData, selectedAreaId]
  );

  const guestDistinctStoresCount = useMemo(
    () => new Set(guestCartItems.map((item) => item.storeId)).size,
    [guestCartItems]
  );

  const guestItemsCount = useMemo(
    () => guestCartItems.reduce((sum, item) => sum + item.quantity, 0),
    [guestCartItems]
  );

  const guestSubtotalPiasters = useMemo(
    () => guestCartItems.reduce((sum, item) => sum + item.finalUnitPricePiasters * item.quantity, 0),
    [guestCartItems]
  );

  const guestDeliveryFees = useMemo(() => {
    if (
      !areasData?.showDeliveryFeeBeforeCart ||
      selectedArea?.baseDeliveryFeePiasters === undefined
    ) {
      return null;
    }
    const baseFee = selectedArea.baseDeliveryFeePiasters;
    const extraStopsFee =
      Math.max(0, guestDistinctStoresCount - 1) * (selectedArea.extraStoreFeePiasters ?? 0);
    return { baseFee, extraStopsFee };
  }, [areasData?.showDeliveryFeeBeforeCart, selectedArea, guestDistinctStoresCount]);

  const guestTotalPiasters =
    guestSubtotalPiasters +
    (guestDeliveryFees ? guestDeliveryFees.baseFee + guestDeliveryFees.extraStopsFee : 0);

  const cart = data?.cart;
  const flattenedServerItems = useMemo(
    () =>
      cart
        ? cart.stores.flatMap((store) =>
            store.items.map((item) => ({
              storeName: store.storeName,
              isStoreOpen: store.isCurrentlyOpen,
              item,
            }))
          )
        : [],
    [cart]
  );

  const serverItemsCount = useMemo(
    () => flattenedServerItems.reduce((sum, entry) => sum + entry.item.quantity, 0),
    [flattenedServerItems]
  );

  const handleApiError = (err: unknown) => {
    showToast({ message: getArabicErrorMessage(err), tone: 'danger' });
  };

  const handleClear = () => {
    if (!isAuthenticated) return;
    showDialog({
      title: APP_STRINGS.cart.clearCart,
      message: APP_STRINGS.cart.clearCartConfirm,
      tone: 'danger',
      dismissible: false,
      actions: [
        { label: APP_STRINGS.common.cancel, variant: 'outline' },
        {
          label: APP_STRINGS.common.confirm,
          variant: 'danger',
          onPress: () => {
            clearCart(undefined, { onError: handleApiError });
          },
        },
      ],
    });
  };

  const renderTopChrome = (showClear: boolean) => {
    if (!isTab) {
      return (
        <Stack.Screen
          options={{
            title: APP_STRINGS.cart.title,
            headerRight: () =>
              showClear ? (
                <Button
                  title={APP_STRINGS.cart.clearCart}
                  variant="ghost"
                  size="sm"
                  loading={isClearing}
                  onPress={handleClear}
                />
              ) : null,
          }}
        />
      );
    }

    return <AppTopHeader />;
  };

  const renderTitleRow = (count: number, showClearIcon: boolean) => (
    <View style={[styles.rowBetween, { gap: spacing.sm }]}>
      {isTab ? (
        <ThemedText variant="h2">{APP_STRINGS.cart.title}</ThemedText>
      ) : (
        <View />
      )}

      <View style={[styles.inlineRow, { gap: spacing.sm }]}>
        <ThemedText variant="small" color="muted">
          {formatProductsCount(count)}
        </ThemedText>

        {isTab && showClearIcon ? (
          <Pressable
            disabled={isClearing}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={APP_STRINGS.cart.clearCart}
            onPress={handleClear}
            style={({ pressed }) => [
              styles.clearIconBtn,
              {
                backgroundColor: colors.surface.sunken,
                borderRadius: radius.full,
                opacity: isClearing ? 0.5 : pressed ? 0.75 : 1,
              },
            ]}>
            <Ionicons name="trash-outline" size={16} color={colors.text.muted} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  const renderCheckoutFooter = (
    label: string,
    totalPiasters: number,
    disabled: boolean,
    onPress: () => void
  ) => (
    <View
      style={[
        styles.footer,
        {
          backgroundColor: colors.surface.raised,
          borderTopColor: colors.border.subtle,
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: footerBottomPadding,
        },
      ]}>
      <Button
        title={`${label} • ${formatPricePiasters(totalPiasters)}`}
        disabled={disabled}
        fullWidth
        size="lg"
        rightIcon={<Ionicons name="arrow-back" size={18} color={colors.brand.onPrimary} />}
        onPress={onPress}
      />
    </View>
  );

  const wrapContainer = (content: React.ReactNode) =>
    isTab ? (
      <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.surface.raised }]}>
        {content}
      </SafeAreaView>
    ) : (
      <View style={styles.flex}>{content}</View>
    );

  // Guest Cart View (stored locally; per-item trash icon removes items)
  if (!isAuthenticated) {
    const isGuestEmpty = guestCartItems.length === 0;

    return (
      <ThemedView style={styles.flex}>
        {wrapContainer(
          <>
            {renderTopChrome(false)}

            <ThemedView style={styles.flex}>
              {isGuestEmpty ? (
                <EmptyState
                  icon="cart-outline"
                  title={APP_STRINGS.cart.emptyTitle}
                  subtitle={APP_STRINGS.cart.emptySubtitle}
                  actionLabel={APP_STRINGS.cart.browseStores}
                  onAction={() => push('/(tabs)')}
                />
              ) : (
                <>
                  <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                      padding: spacing.lg,
                      gap: spacing.md,
                      paddingBottom: spacing.xl,
                    }}>
                    {renderTitleRow(guestItemsCount, false)}

                    <View style={{ gap: spacing.sm }}>
                      {guestCartItems.map((item) => {
                        const maxQty = item.maxQtyPerOrder ?? 99;
                        return (
                          <CartItemCard
                            key={item.variantId}
                            productName={item.productName}
                            variantLabel={item.variantLabel}
                            storeName={item.storeName}
                            isStoreOpen={item.isStoreOpen}
                            imageUrl={item.imageUrl}
                            quantity={item.quantity}
                            unitPricePiasters={item.unitPricePiasters}
                            finalUnitPricePiasters={item.finalUnitPricePiasters}
                            totalPricePiasters={item.finalUnitPricePiasters * item.quantity}
                            notes={item.notes}
                            onPressProduct={() => push(`/product/${item.productId}`)}
                            onDecrementOrRemove={() => {
                              if (item.quantity <= 1) {
                                void removeGuestCartItem(item.variantId);
                              } else {
                                void updateGuestCartItemQty(item.variantId, item.quantity - 1);
                              }
                            }}
                            onIncrement={() => {
                              if (item.quantity < maxQty) {
                                void updateGuestCartItemQty(item.variantId, item.quantity + 1);
                              } else {
                                showToast({
                                  message: `${APP_STRINGS.product.maxQtyHint} ${maxQty}`,
                                  tone: 'warning',
                                });
                              }
                            }}
                          />
                        );
                      })}
                    </View>

                    <CodPaymentCard />

                    <Card elevated style={{ gap: spacing.sm }}>
                      <SummaryRow
                        label={APP_STRINGS.cart.subtotal}
                        value={formatPricePiasters(guestSubtotalPiasters)}
                      />

                      {guestDeliveryFees ? (
                        <>
                          <SummaryRow
                            label={APP_STRINGS.cart.deliveryFee}
                            value={formatPricePiasters(guestDeliveryFees.baseFee)}
                          />
                          {guestDeliveryFees.extraStopsFee > 0 ? (
                            <SummaryRow
                              label={APP_STRINGS.cart.extraStopsFee}
                              value={formatPricePiasters(guestDeliveryFees.extraStopsFee)}
                            />
                          ) : null}
                        </>
                      ) : null}

                      <SummaryRow
                        label={APP_STRINGS.cart.totalShort}
                        value={formatPricePiasters(guestTotalPiasters)}
                        emphasis
                      />
                    </Card>

                    {!guestDeliveryFees ? (
                      <ThemedText variant="small" color="muted" style={styles.centerText}>
                        {APP_STRINGS.cart.guestDeliveryNote}
                      </ThemedText>
                    ) : null}
                  </ScrollView>

                  {renderCheckoutFooter(
                    APP_STRINGS.cart.guestCheckoutNow,
                    guestTotalPiasters,
                    false,
                    () => push({ pathname: '/(auth)/login', params: { redirect: '/checkout' } })
                  )}
                </>
              )}
            </ThemedView>
          </>
        )}
      </ThemedView>
    );
  }

  const isEmpty = !cart || flattenedServerItems.length === 0;
  const canCheckout =
    Boolean(selectedAddress) &&
    !isEmpty &&
    !cart.hasUnavailableItems &&
    cart.minOrderCheck.satisfied &&
    cart.maxOrderCheck.satisfied;

  return (
    <ThemedView style={styles.flex}>
      {wrapContainer(
        <>
          {renderTopChrome(!isEmpty)}

          <ThemedView style={styles.flex}>
            {isLoading ? (
              <LoadingState />
            ) : error ? (
              <ErrorState message={getArabicErrorMessage(error)} onRetry={refetch} />
            ) : isEmpty ? (
              <EmptyState
                icon="cart-outline"
                title={APP_STRINGS.cart.emptyTitle}
                subtitle={APP_STRINGS.cart.emptySubtitle}
                actionLabel={APP_STRINGS.cart.browseStores}
                onAction={() => push('/(tabs)')}
              />
            ) : (
              <>
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{
                    padding: spacing.lg,
                    gap: spacing.md,
                    paddingBottom: spacing.xl,
                  }}>
                {renderTitleRow(serverItemsCount, true)}

                {!selectedAddress ? (
                  <Card
                    padding="md"
                    style={{
                      backgroundColor: colors.brand.primarySoft,
                      borderColor: colors.brand.inversePrimary,
                    }}>
                    <View style={[styles.rowBetween, { gap: spacing.sm }]}>
                      <View style={[styles.inlineRow, styles.flex, { gap: spacing.sm }]}>
                        <Ionicons
                          name="location-outline"
                          size={20}
                          color={colors.brand.primary}
                        />
                        <ThemedText variant="caption" color="primary" style={styles.flex}>
                          {APP_STRINGS.cart.addAddressPrompt}
                        </ThemedText>
                      </View>
                      <Button
                        title={APP_STRINGS.cart.addAddressBtn}
                        size="sm"
                        onPress={() => push('/addresses/form')}
                      />
                    </View>
                  </Card>
                ) : !isTab ? (
                  <Card subtle padding="md">
                    <View style={[styles.rowBetween, { gap: spacing.sm }]}>
                      <View style={[styles.flex, { gap: spacing.xxs }]}>
                        <ThemedText variant="small" color="muted">
                          {APP_STRINGS.cart.deliveryAddressLabel}
                        </ThemedText>
                        <ThemedText variant="bodyMedium" numberOfLines={1}>
                          {`${selectedAddress.label} - ${selectedAddress.areaNameAr} (${selectedAddress.street})`}
                        </ThemedText>
                      </View>
                      <Button
                        title={APP_STRINGS.common.edit}
                        variant="outline"
                        size="sm"
                        onPress={() => push('/addresses')}
                      />
                    </View>
                  </Card>
                ) : null}

                {cart.hasUnavailableItems ? (
                  <NoticeBanner tone="danger" message={APP_STRINGS.cart.unavailableWarning} />
                ) : null}

                {cart.minOrderCheck.enabled && !cart.minOrderCheck.satisfied ? (
                  <NoticeBanner
                    tone="warning"
                    message={`${APP_STRINGS.cart.minOrderWarning} ${formatPricePiasters(
                      cart.minOrderCheck.minAmountPiasters
                    )}`}
                  />
                ) : null}

                {cart.maxOrderCheck.enabled && !cart.maxOrderCheck.satisfied ? (
                  <NoticeBanner
                    tone="warning"
                    message={`${APP_STRINGS.cart.maxOrderWarning} ${formatPricePiasters(
                      cart.maxOrderCheck.maxAmountPiasters
                    )}`}
                  />
                ) : null}

                <View style={{ gap: spacing.sm }}>
                  {flattenedServerItems.map(({ storeName, isStoreOpen, item }) => (
                    <CartItemCard
                      key={item.cartItemId}
                      productName={item.productName}
                      variantLabel={item.variantLabel}
                      storeName={storeName}
                      isStoreOpen={isStoreOpen}
                      imageUrl={item.imageUrl}
                      quantity={item.quantity}
                      unitPricePiasters={item.unitPricePiasters}
                      finalUnitPricePiasters={item.finalUnitPricePiasters}
                      totalPricePiasters={item.totalPricePiasters}
                      notes={item.notes}
                      isAvailable={item.isAvailable}
                      unavailableMessage={item.unavailableMessage}
                      disabled={isClearing}
                      onPressProduct={() => push(`/product/${item.productId}`)}
                      onDecrementOrRemove={() => {
                        if (item.quantity <= 1) {
                          removeItem(item.cartItemId, { onError: handleApiError });
                        } else {
                          updateItem(
                            {
                              cartItemId: item.cartItemId,
                              quantity: item.quantity - 1,
                            },
                            { onError: handleApiError }
                          );
                        }
                      }}
                      onIncrement={() =>
                        updateItem(
                          {
                            cartItemId: item.cartItemId,
                            quantity: item.quantity + 1,
                          },
                          { onError: handleApiError }
                        )
                      }
                    />
                  ))}
                </View>

                <CodPaymentCard />

                <Card elevated style={{ gap: spacing.sm }}>
                  <SummaryRow
                    label={APP_STRINGS.cart.subtotal}
                    value={formatPricePiasters(cart.subtotalPiasters)}
                  />

                  {cart.deliveryFeeBreakdown ? (
                    <>
                      <SummaryRow
                        label={APP_STRINGS.cart.deliveryFee}
                        value={formatPricePiasters(cart.deliveryFeeBreakdown.baseDeliveryFeePiasters)}
                      />
                      {cart.deliveryFeeBreakdown.extraStopsFeePiasters > 0 ? (
                        <SummaryRow
                          label={APP_STRINGS.cart.extraStopsFee}
                          value={formatPricePiasters(cart.deliveryFeeBreakdown.extraStopsFeePiasters)}
                        />
                      ) : null}
                    </>
                  ) : null}

                  {cart.appliedDebtPiasters > 0 ? (
                    <SummaryRow
                      label={APP_STRINGS.cart.appliedDebt}
                      value={formatPricePiasters(cart.appliedDebtPiasters)}
                      tone="warning"
                    />
                  ) : null}

                  <SummaryRow
                    label={APP_STRINGS.cart.totalShort}
                    value={formatPricePiasters(cart.totalCustomerDuePiasters)}
                    emphasis
                  />
                </Card>
              </ScrollView>

              {renderCheckoutFooter(
                APP_STRINGS.cart.checkoutNow,
                cart.totalCustomerDuePiasters,
                !canCheckout,
                () => push('/checkout')
              )}
            </>
            )}
          </ThemedView>
        </>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clearIconBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    textAlign: 'center',
  },
  footer: {
    borderTopWidth: 1,
  },
});
