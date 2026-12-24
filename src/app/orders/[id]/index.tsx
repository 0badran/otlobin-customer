import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { TrackingDriverCard } from "@/components/domain/order-tracking/tracking-driver-card";
import { Badge, OrderStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { SummaryRow } from "@/components/ui/summary-row";
import { TextField } from "@/components/ui/text-field";
import { ThemedText } from "@/components/ui/themed-text";
import { ThemedView } from "@/components/ui/themed-view";
import {
  APP_STRINGS,
  ISSUE_STATUS_LABELS,
  ISSUE_TYPE_LABELS,
  STOP_STATUS_LABELS,
  SUBSTITUTION_PREFERENCE_OPTIONS,
} from "@/constants/strings";
import {
  useCancelOrder,
  useConfirmOrderReceipt,
  useOrderDetail,
  useOrderIssues,
} from "@/hooks/fetch-hooks/use-orders";
import { useTheme } from "@/hooks/use-theme";
import { showToast } from "@/stores/feedback-store";
import { getArabicErrorMessage } from "@/utils/api-errors";
import { formatDateTimeArabic, formatPricePiasters } from "@/utils/formatters";

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);
  const { push } = useRouter();
  const { colors, spacing } = useTheme();

  const [cancelReason, setCancelReason] = useState("");
  const [showCancelForm, setShowCancelForm] = useState(false);

  const { data, isLoading, error, refetch } = useOrderDetail(orderId);
  const { data: issuesData } = useOrderIssues(orderId);

  const { mutateAsync: cancelOrder, isPending: isCancelling } =
    useCancelOrder(orderId);
  const { mutateAsync: confirmReceipt, isPending: isConfirming } =
    useConfirmOrderReceipt(orderId);

  if (isLoading) {
    return (
      <ThemedView style={styles.flex}>
        <LoadingState />
      </ThemedView>
    );
  }

  if (error || !data) {
    return (
      <ThemedView style={styles.flex}>
        <ErrorState message={getArabicErrorMessage(error)} onRetry={refetch} />
      </ThemedView>
    );
  }

  const { order, stops } = data;
  const issues = issuesData?.issues ?? [];
  const substitutionLabel = SUBSTITUTION_PREFERENCE_OPTIONS.find(
    (option) => option.value === order.substitutionPreference,
  )?.label;
  const isEndedOrder =
    order.displayStatus === "delivered" ||
    order.displayStatus === "cancelled" ||
    order.displayStatus === "returning" ||
    order.displayStatus === "returned";

  const handleCancelOrder = async () => {
    try {
      await cancelOrder(cancelReason);
      setShowCancelForm(false);
    } catch (err) {
      showToast({ message: getArabicErrorMessage(err), tone: "danger" });
    }
  };

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen
        options={{
          title: `${APP_STRINGS.orders.orderNumberPrefix} ${order.orderNumber}`,
        }}
      />

      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          gap: spacing.lg,
          paddingBottom: spacing.xxxl,
        }}
      >
        {/* Header Summary */}
        <Card elevated style={{ gap: spacing.sm }}>
          <View style={styles.rowBetween}>
            <ThemedText variant="h2">{order.orderNumber}</ThemedText>
            <OrderStatusBadge status={order.displayStatus} />
          </View>
          <ThemedText variant="caption" color="muted">
            {formatDateTimeArabic(order.createdAt)}
          </ThemedText>
          {order.estimatedDeliveryAt ? (
            <ThemedText variant="caption" color="secondary">
              {`الوقت المتوقع للتوصيل: ${formatDateTimeArabic(order.estimatedDeliveryAt)}`}
            </ThemedText>
          ) : null}
          {order.customerConfirmedAt ? (
            <ThemedText variant="small" color="success">
              {`${APP_STRINGS.orders.receiptConfirmed} ${formatDateTimeArabic(
                order.customerConfirmedAt,
              )}`}
            </ThemedText>
          ) : null}
          <ThemedText variant="caption" color="secondary">
            {`${order.addressSnapshot.label}: ${order.addressSnapshot.areaNameAr} — ${order.addressSnapshot.street}`}
          </ThemedText>
          {substitutionLabel ? (
            <ThemedText variant="caption" color="secondary">
              {`${APP_STRINGS.checkout.substitutionSectionTitle}: ${substitutionLabel}`}
            </ThemedText>
          ) : null}
        </Card>

        {/* Primary Actions */}
        <View style={{ gap: spacing.sm }}>
          {!isEndedOrder ? (
            <Button
              title={APP_STRINGS.orders.trackOrder}
              variant="primary"
              fullWidth
              onPress={() => push(`/orders/${order.id}/tracking`)}
            />
          ) : null}

          {order.displayStatus === "delivered" && !order.customerConfirmedAt ? (
            <Button
              title={APP_STRINGS.orders.confirmReceipt}
              loading={isConfirming}
              fullWidth
              onPress={() => void confirmReceipt()}
            />
          ) : null}

          {order.displayStatus === "delivered" ? (
            <Button
              title={APP_STRINGS.orders.rateOrder}
              variant="outline"
              fullWidth
              onPress={() => push(`/orders/${order.id}/rate`)}
            />
          ) : null}

          {order.canSelfCancel ? (
            showCancelForm ? (
              <Card style={{ gap: spacing.sm }}>
                <TextField
                  placeholder={APP_STRINGS.orders.cancelReasonPlaceholder}
                  value={cancelReason}
                  onChangeText={setCancelReason}
                  maxLength={300}
                />
                <View style={[styles.actionsRow, { gap: spacing.sm }]}>
                  <Button
                    title={APP_STRINGS.common.confirm}
                    variant="danger"
                    size="sm"
                    loading={isCancelling}
                    style={styles.flex}
                    onPress={handleCancelOrder}
                  />
                  <Button
                    title={APP_STRINGS.common.back}
                    variant="outline"
                    size="sm"
                    style={styles.flex}
                    onPress={() => setShowCancelForm(false)}
                  />
                </View>
              </Card>
            ) : (
              <Button
                title={APP_STRINGS.orders.cancelOrder}
                variant="outline"
                fullWidth
                onPress={() => setShowCancelForm(true)}
              />
            )
          ) : null}
        </View>

        {/* Driver Card (when assigned) */}
        {data.driver ? (
          <TrackingDriverCard
            driver={{
              name: data.driver.name,
              phone: data.driver.phone,
              lastPosition: null,
            }}
          />
        ) : null}

        {/* Stops Breakdown */}
        {stops.map((stop) => (
          <Card key={stop.id} elevated style={{ gap: spacing.md }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1, gap: spacing.xxs }}>
                <ThemedText variant="subtitle">{stop.storeName}</ThemedText>
                <ThemedText variant="small" color="muted">
                  {`${stop.stopCode} • ${STOP_STATUS_LABELS[stop.status]}`}
                </ThemedText>
              </View>
            </View>

            {stop.items.map((item) => (
              <View
                key={item.id}
                style={[
                  styles.rowBetween,
                  {
                    borderTopWidth: 1,
                    borderTopColor: colors.border.subtle,
                    paddingTop: spacing.sm,
                    opacity: item.isRemovedByStore ? 0.55 : 1,
                  },
                ]}
              >
                <View style={{ flex: 1, gap: spacing.xxs }}>
                  <ThemedText
                    variant="bodyMedium"
                    style={
                      item.isRemovedByStore
                        ? { textDecorationLine: "line-through" }
                        : undefined
                    }
                  >
                    {`${item.quantity} × ${item.productNameSnapshot}`}
                  </ThemedText>
                  <ThemedText variant="small" color="muted">
                    {item.variantLabelSnapshot}
                  </ThemedText>
                  <View style={[styles.actionsRow, { gap: spacing.xs }]}>
                    {item.isRemovedByStore ? (
                      <Badge
                        label={APP_STRINGS.orders.removedByStore}
                        tone="danger"
                      />
                    ) : null}
                    {item.isSubstituted ? (
                      <Badge
                        label={APP_STRINGS.orders.substitutedBadge}
                        tone="info"
                      />
                    ) : null}
                  </View>
                </View>
                <ThemedText variant="label">
                  {formatPricePiasters(item.totalPricePiasters)}
                </ThemedText>
              </View>
            ))}

            <View
              style={[
                styles.rowBetween,
                {
                  borderTopWidth: 1,
                  borderTopColor: colors.border.subtle,
                  paddingTop: spacing.sm,
                },
              ]}
            >
              <ThemedText variant="caption" color="muted">
                {APP_STRINGS.cart.subtotal}
              </ThemedText>
              <ThemedText variant="label">
                {formatPricePiasters(stop.subtotalPiasters)}
              </ThemedText>
            </View>
          </Card>
        ))}

        {/* Financial Breakdown */}
        <Card elevated style={{ gap: spacing.sm }}>
          <SummaryRow
            label={APP_STRINGS.cart.subtotal}
            value={formatPricePiasters(order.subtotalPiasters)}
          />
          <SummaryRow
            label={APP_STRINGS.cart.deliveryFee}
            value={formatPricePiasters(
              order.baseDeliveryFeePiasters + order.extraStopsFeePiasters,
            )}
          />
          {order.appliedDebtPiasters > 0 ? (
            <SummaryRow
              label={APP_STRINGS.cart.appliedDebt}
              value={formatPricePiasters(order.appliedDebtPiasters)}
              tone="warning"
            />
          ) : null}
          <SummaryRow
            label={APP_STRINGS.cart.totalDue}
            value={formatPricePiasters(order.totalCustomerDuePiasters)}
            emphasis
          />
        </Card>

        {/* Order Issues */}
        {issues.length > 0 ? (
          <Card elevated style={{ gap: spacing.sm }}>
            <ThemedText variant="subtitle">
              {APP_STRINGS.orders.viewIssues}
            </ThemedText>
            {issues.map((issue) => (
              <View
                key={issue.id}
                style={{
                  borderTopWidth: 1,
                  borderTopColor: colors.border.subtle,
                  paddingTop: spacing.sm,
                  gap: spacing.xs,
                }}
              >
                <View style={styles.rowBetween}>
                  <ThemedText variant="label">
                    {ISSUE_TYPE_LABELS[issue.issueType]}
                  </ThemedText>
                  <Badge
                    label={ISSUE_STATUS_LABELS[issue.status]}
                    tone="info"
                  />
                </View>
                <ThemedText variant="caption" color="secondary">
                  {issue.description}
                </ThemedText>
                {issue.adminReply ? (
                  <ThemedText variant="small" color="onPrimary">
                    {`${APP_STRINGS.issues.adminReply} ${issue.adminReply}`}
                  </ThemedText>
                ) : null}
              </View>
            ))}
          </Card>
        ) : null}

        <Button
          title={APP_STRINGS.orders.reportIssue}
          variant="ghost"
          fullWidth
          onPress={() => push(`/orders/${order.id}/report-issue`)}
        />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
  },
});
