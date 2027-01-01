import Ionicons from "@expo/vector-icons/Ionicons";
import * as Crypto from "expo-crypto";
import { Stack, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { AuthGateCard } from "@/components/domain/auth-gate-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { NoticeBanner } from "@/components/ui/notice-banner";
import { ResponsiveContainer } from "@/components/ui/responsive-container";
import { SectionHeader } from "@/components/ui/section-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { SummaryRow } from "@/components/ui/summary-row";
import { ThemedText } from "@/components/ui/themed-text";
import { ThemedView } from "@/components/ui/themed-view";
import {
  APP_STRINGS,
  SUBSTITUTION_PREFERENCE_OPTIONS,
} from "@/constants/strings";
import { useAuth } from "@/contexts/auth-context";
import { useCart } from "@/hooks/fetch-hooks/use-cart";
import { useAddresses } from "@/hooks/fetch-hooks/use-customer";
import { useCheckout } from "@/hooks/fetch-hooks/use-orders";
import { useResponsive } from "@/hooks/use-responsive";
import { useSelectedAddress } from "@/hooks/use-selected-address";
import { useTheme } from "@/hooks/use-theme";
import { showToast } from "@/stores/feedback-store";
import type { SubstitutionPreference } from "@/types/api";
import { ApiClientError, getArabicErrorMessage } from "@/utils/api-errors";
import {
  formatDeliveryAreaLabel,
  formatPricePiasters,
} from "@/utils/formatters";
import { formatAddressLine } from "@/utils/reverse-geocode";

export default function CheckoutScreen() {
  const { push, replace } = useRouter();
  const { colors, radius, spacing } = useTheme();
  const { horizontalPadding, isLargeTablet } = useResponsive();
  const { isAuthenticated, setSelectedAddressId } = useAuth();
  const {
    addresses,
    selectedAddress: activeAddress,
    activeAddressId,
    isLoading: loadingAddresses,
  } = useSelectedAddress();

  const { refetch: refetchAddresses } = useAddresses();
  const {
    data: cartData,
    isLoading: loadingCart,
    error: cartError,
    refetch,
  } = useCart(activeAddressId);
  const {
    mutateAsync: checkout,
    isPending,
    error: checkoutError,
  } = useCheckout();

  useEffect(() => {
    if (
      cartError instanceof ApiClientError &&
      cartError.code === "ADDRESS_NOT_FOUND"
    ) {
      void setSelectedAddressId(null);
      void refetchAddresses();
    }
  }, [cartError, setSelectedAddressId, refetchAddresses]);

  const [substitutionPreference, setSubstitutionPreference] =
    useState<SubstitutionPreference>("refund");
  const [idempotencyKey] = useState(() => Crypto.randomUUID());

  const handlePlaceOrder = async () => {
    if (!activeAddressId) return;
    try {
      const res = await checkout({
        addressId: activeAddressId,
        substitutionPreference,
        idempotencyKey,
      });
      if (res.replayed) {
        showToast({
          message: APP_STRINGS.checkout.orderReplayedNote,
          tone: "info",
        });
      }
      replace(`/orders/${res.order.id}/tracking`);
    } catch {
      // Displayed inline below
    }
  };

  if (!isAuthenticated) {
    return (
      <ThemedView style={styles.flex}>
        <Stack.Screen options={{ title: APP_STRINGS.checkout.title }} />
        <AuthGateCard />
      </ThemedView>
    );
  }

  if (loadingAddresses || loadingCart) {
    return (
      <ThemedView style={styles.flex}>
        <LoadingState />
      </ThemedView>
    );
  }

  if (cartError) {
    return (
      <ThemedView style={styles.flex}>
        <ErrorState
          message={getArabicErrorMessage(cartError)}
          onRetry={refetch}
        />
      </ThemedView>
    );
  }

  const cart = cartData?.cart;
  if (!cart || cart.stores.length === 0) {
    return (
      <ThemedView style={styles.flex}>
        <EmptyState
          icon="cart-outline"
          title={APP_STRINGS.cart.emptyTitle}
          actionLabel={APP_STRINGS.cart.browseStores}
          onAction={() => replace("/(tabs)")}
        />
      </ThemedView>
    );
  }

  const deliveryCoverageError = cart.deliveryCoverageError ?? null;
  const deliveryAreaLabel = formatDeliveryAreaLabel(
    cart.deliveryFeeBreakdown?.areaName,
    cart.deliveryFeeBreakdown?.areaMatchType,
  );
  const isCheckoutDisabled =
    !activeAddress ||
    activeAddress.isSupported === false ||
    Boolean(deliveryCoverageError) ||
    cart.hasUnavailableItems;
  const isLocationCheckoutError =
    checkoutError instanceof ApiClientError &&
    checkoutError.code === "LOCATION_OUT_OF_SUPPORT";

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen options={{ title: APP_STRINGS.checkout.title }} />

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingVertical: spacing.lg,
          paddingBottom: spacing.xxxl,
        }}
      >
        <ResponsiveContainer
          variant={isLargeTablet ? "wide" : "reading"}
          style={
            isLargeTablet
              ? [styles.splitRow, { gap: spacing.xl }]
              : { gap: spacing.lg }
          }
        >
          <View
            style={[
              isLargeTablet ? styles.splitMain : null,
              { gap: spacing.lg },
            ]}
          >
            {/* Address Selection */}
            <View style={{ gap: spacing.sm }}>
              <SectionHeader
                title={APP_STRINGS.checkout.addressSectionTitle}
                variant="subtitle"
                rightSlot={
                  <Button
                    title={APP_STRINGS.cart.addAddressBtn}
                    variant="ghost"
                    size="sm"
                    onPress={() => push("/addresses/form")}
                  />
                }
              />

              {addresses.length === 0 ? (
                <Card subtle>
                  <ThemedText variant="body" color="muted">
                    {APP_STRINGS.cart.addAddressPrompt}
                  </ThemedText>
                </Card>
              ) : (
                addresses.map((addr) => {
                  const selected = addr.id === activeAddressId;
                  const isUnsupported = addr.isSupported === false;
                  const addressLine = formatAddressLine({
                    areaName: addr.areaName,
                    areaMatchType: addr.areaMatchType,
                    street: addr.street,
                  });
                  return (
                    <Pressable
                      key={addr.id}
                      onPress={() => {
                        if (isUnsupported) {
                          push({
                            pathname: "/addresses/form",
                            params: { id: String(addr.id) },
                          });
                          return;
                        }
                        void setSelectedAddressId(addr.id);
                      }}
                      style={[
                        styles.selectCard,
                        {
                          backgroundColor:
                            selected && !isUnsupported
                              ? colors.brand.primarySoft
                              : colors.surface.raised,
                          borderColor: isUnsupported
                            ? colors.status.warning
                            : selected
                              ? colors.border.focus
                              : colors.border.default,
                          borderRadius: radius.md,
                          padding: spacing.md,
                        },
                      ]}
                    >
                      <View style={{ flex: 1, gap: spacing.xxs }}>
                        <View
                          style={[styles.addressTitleRow, { gap: spacing.xs }]}
                        >
                          <ThemedText variant="bodyMedium">
                            {addr.label}
                          </ThemedText>
                          {isUnsupported ? (
                            <Badge
                              label={APP_STRINGS.addresses.unsupportedBadge}
                              tone="warning"
                            />
                          ) : null}
                        </View>
                        <ThemedText variant="caption" color="secondary">
                          {addressLine}
                        </ThemedText>
                        {isUnsupported ? (
                          <ThemedText variant="small" color="warning">
                            {APP_STRINGS.addresses.editLocationOnMap}
                          </ThemedText>
                        ) : null}
                      </View>
                      {selected && !isUnsupported ? (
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
            </View>

            {/* Substitution Preference */}
            <View style={{ gap: spacing.sm }}>
              <ThemedText variant="subtitle">
                {APP_STRINGS.checkout.substitutionSectionTitle}
              </ThemedText>
              {SUBSTITUTION_PREFERENCE_OPTIONS.map((option) => {
                const selected = substitutionPreference === option.value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => setSubstitutionPreference(option.value)}
                    style={[
                      styles.selectCard,
                      {
                        backgroundColor: selected
                          ? colors.brand.primarySoft
                          : colors.surface.raised,
                        borderColor: selected
                          ? colors.border.focus
                          : colors.border.default,
                        borderRadius: radius.md,
                        padding: spacing.md,
                      },
                    ]}
                  >
                    <View style={{ flex: 1, gap: spacing.xxs }}>
                      <ThemedText variant="bodyMedium">
                        {option.label}
                      </ThemedText>
                      <ThemedText variant="small" color="muted">
                        {option.description}
                      </ThemedText>
                    </View>
                    <Ionicons
                      name={selected ? "radio-button-on" : "radio-button-off"}
                      size={20}
                      color={
                        selected
                          ? colors.brand.onPrimarySoft
                          : colors.text.muted
                      }
                    />
                  </Pressable>
                );
              })}
            </View>

            {/* Payment Method (COD Only) */}
          </View>

          <View
            style={[
              isLargeTablet ? styles.splitSide : null,
              { gap: spacing.lg },
            ]}
          >
            <Card subtle style={{ gap: spacing.xs }}>
              <ThemedText variant="subtitle">
                {APP_STRINGS.checkout.paymentMethodTitle}
              </ThemedText>
              <ThemedText variant="bodyMedium" color="onPrimarySoft">
                {APP_STRINGS.checkout.codOnlyTitle}
              </ThemedText>
              <ThemedText variant="small" color="secondary">
                {APP_STRINGS.checkout.codOnlySubtitle}
              </ThemedText>
            </Card>

            {deliveryCoverageError ? (
              <NoticeBanner
                tone="warning"
                message={deliveryCoverageError}
                actionLabel={APP_STRINGS.cart.changeAddressBtn}
                onAction={() => push("/addresses")}
              />
            ) : null}

            {/* Order Summary */}
            <Card elevated style={{ gap: spacing.sm }}>
              <SummaryRow
                label={APP_STRINGS.cart.subtotal}
                value={formatPricePiasters(cart.subtotalPiasters)}
              />
              {!deliveryCoverageError && cart.deliveryFeeBreakdown ? (
                <>
                  <SummaryRow
                    label={
                      deliveryAreaLabel
                        ? `${APP_STRINGS.cart.deliveryFee} (${deliveryAreaLabel})`
                        : APP_STRINGS.cart.deliveryFee
                    }
                    value={formatPricePiasters(
                      cart.deliveryFeeBreakdown.baseDeliveryFeePiasters,
                    )}
                  />
                  {cart.deliveryFeeBreakdown.extraStopsFeePiasters > 0 ? (
                    <SummaryRow
                      label={APP_STRINGS.cart.extraStopsFee}
                      value={formatPricePiasters(
                        cart.deliveryFeeBreakdown.extraStopsFeePiasters,
                      )}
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
                label={APP_STRINGS.cart.totalDue}
                value={formatPricePiasters(cart.totalCustomerDuePiasters)}
                emphasis
              />
            </Card>

            {checkoutError ? (
              <NoticeBanner
                tone="danger"
                message={getArabicErrorMessage(checkoutError)}
                actionLabel={
                  isLocationCheckoutError
                    ? APP_STRINGS.cart.changeAddressBtn
                    : undefined
                }
                onAction={
                  isLocationCheckoutError ? () => push("/addresses") : undefined
                }
              />
            ) : null}

            {isLargeTablet ? (
              <Button
                title={APP_STRINGS.checkout.placeOrder}
                disabled={isCheckoutDisabled}
                loading={isPending}
                fullWidth
                size="lg"
                onPress={handlePlaceOrder}
              />
            ) : null}
          </View>
        </ResponsiveContainer>
      </ScrollView>

      {!isLargeTablet ? (
        <View
          style={[
            styles.footer,
            {
              backgroundColor: colors.surface.raised,
              borderTopColor: colors.border.default,
              paddingHorizontal: horizontalPadding,
              paddingVertical: spacing.lg,
            },
          ]}
        >
          <ResponsiveContainer variant="reading">
            <Button
              title={APP_STRINGS.checkout.placeOrder}
              disabled={isCheckoutDisabled}
              loading={isPending}
              fullWidth
              size="lg"
              onPress={handlePlaceOrder}
            />
          </ResponsiveContainer>
        </View>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  selectCard: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderCurve: "continuous",
  },
  addressTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },
  footer: {
    borderTopWidth: 1,
  },
  splitRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  splitMain: {
    flex: 1.35,
  },
  splitSide: {
    flex: 1,
    maxWidth: 380,
  },
});
