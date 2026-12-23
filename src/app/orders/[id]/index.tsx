import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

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
} from "@/constants/strings";
import {
  useCancelOrder,
  useCancelOrderStop,
  useConfirmOrderReceipt,
  useDecideSubstitution,
  useOrderDetail,
  useOrderIssues,
  useReorder,
} from "@/hooks/fetch-hooks/use-orders";
import { useTheme } from "@/hooks/use-theme";
import { showDialog, showToast } from "@/stores/feedback-store";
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
  const { mutateAsync: cancelStop, isPending: isCancellingStop } =
    useCancelOrderStop(orderId);
  const { mutateAsync: confirmReceipt, isPending: isConfirming } =
    useConfirmOrderReceipt(orderId);
  const { mutateAsync: decideSub, isPending: isDeciding } =
    useDecideSubstitution(orderId);
  const { mutateAsync: reorder, isPending: isReordering } = useReorder(orderId);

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

  const { order, pendingItemDecisions, stops } = data;
  const issues = issuesData?.issues ?? [];

  const handleReorder = async () => {
    try {
      const res = await reorder();
      const summary =
        res.skipped.length > 0
          ? `تمت إضافة ${res.added.length} صنف للسلة. تم تخطي ${res.skipped.length} صنف:\n${res.skipped
              .map((s) => `• ${s.productName}: ${s.message}`)
              .join("\n")}`
          : `تمت إضافة ${res.added.length} صنف إلى السلة.`;
      showDialog({
        title: APP_STRINGS.orders.reorder,
        message: summary,
        tone: res.skipped.length > 0 ? "warning" : "success",
        actions: [
          { label: APP_STRINGS.common.close, variant: "outline" },
          {
            label: APP_STRINGS.tabs.cart,
            variant: "primary",
            onPress: () => push("/view-cart"),
          },
        ],
      });
    } catch (err) {
      showToast({ message: getArabicErrorMessage(err), tone: "danger" });
    }
  };

  const handleCancelOrder = async () => {
    try {
      await cancelOrder(cancelReason);
      setShowCancelForm(false);
    } catch (err) {
      showToast({ message: getArabicErrorMessage(err), tone: "danger" });
    }
  };

  const handleCancelStop = (stopId: number, storeName: string) => {
    showDialog({
      title: APP_STRINGS.orders.cancelStop,
      message: `هل تريد إلغاء طلب متجر "${storeName}"؟`,
      tone: "danger",
      dismissible: false,
      actions: [
        { label: APP_STRINGS.common.cancel, variant: "outline" },
        {
          label: APP_STRINGS.common.confirm,
          variant: "danger",
          onPress: async () => {
            try {
              await cancelStop(stopId);
            } catch (err) {
              showToast({
                message: getArabicErrorMessage(err),
                tone: "danger",
              });
            }
          },
        },
      ],
    });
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
        </Card>

        {/* Pending Substitution Decisions */}
        {pendingItemDecisions.length > 0 ? (
          <Card
            style={{
              backgroundColor: colors.status.warningSoft,
              borderColor: colors.status.warning,
              gap: spacing.md,
            }}
          >
            <View style={{ gap: spacing.xxs }}>
              <ThemedText variant="title" color="warning">
                {APP_STRINGS.orders.pendingDecisionsTitle}
              </ThemedText>
              <ThemedText variant="caption" color="secondary">
                {APP_STRINGS.orders.pendingDecisionsSubtitle}
              </ThemedText>
            </View>

            {pendingItemDecisions.map((decision) => (
              <Card
                key={decision.substitutionId}
                padding="md"
                style={{ gap: spacing.sm }}
              >
                <ThemedText variant="subtitle">{decision.itemName}</ThemedText>
                <ThemedText variant="small" color="muted">
                  {`سعر الصنف الأصلي: ${formatPricePiasters(decision.originalUnitPricePiasters)}`}
                </ThemedText>
                {decision.substituteName ? (
                  <ThemedText variant="bodyMedium" color="primary">
                    {`${APP_STRINGS.orders.proposedSubstitute} ${decision.substituteName} (${formatPricePiasters(
                      decision.substituteUnitPricePiasters,
                    )})`}
                  </ThemedText>
                ) : (
                  <ThemedText variant="caption" color="danger">
                    {APP_STRINGS.orders.noSubstituteProposed}
                  </ThemedText>
                )}

                <View style={[styles.actionsRow, { gap: spacing.sm }]}>
                  {decision.options.includes("substitute") &&
                  decision.substituteName ? (
                    <Button
                      title={APP_STRINGS.orders.acceptSubstitute}
                      size="sm"
                      loading={isDeciding}
                      style={styles.flex}
                      onPress={() =>
                        void decideSub({
                          substitutionId: decision.substitutionId,
                          action: "substitute",
                        })
                      }
                    />
                  ) : null}
                  <Button
                    title={APP_STRINGS.orders.takeRefund}
                    variant="outline"
                    size="sm"
                    loading={isDeciding}
                    style={styles.flex}
                    onPress={() =>
                      void decideSub({
                        substitutionId: decision.substitutionId,
                        action: "refund",
                      })
                    }
                  />
                </View>
              </Card>
            ))}
          </Card>
        ) : null}

        {/* Primary Actions */}
        <View style={{ gap: spacing.sm }}>
          <Button
            title={APP_STRINGS.orders.trackOrder}
            variant="secondary"
            fullWidth
            onPress={() => push(`/orders/${order.id}/tracking`)}
          />

          {order.displayStatus === "delivered" && !order.customerConfirmedAt ? (
            <Button
              title={APP_STRINGS.orders.confirmReceipt}
              loading={isConfirming}
              fullWidth
              onPress={() => void confirmReceipt()}
            />
          ) : null}

          <View style={[styles.actionsRow, { gap: spacing.sm }]}>
            <Button
              title={APP_STRINGS.orders.reorder}
              variant="outline"
              loading={isReordering}
              style={styles.flex}
              onPress={handleReorder}
            />
            {order.displayStatus === "delivered" ? (
              <Button
                title={APP_STRINGS.orders.rateOrder}
                variant="outline"
                style={styles.flex}
                onPress={() => push(`/orders/${order.id}/rate`)}
              />
            ) : null}
          </View>

          <Button
            title={APP_STRINGS.orders.reportIssue}
            variant="ghost"
            fullWidth
            onPress={() => push(`/orders/${order.id}/report-issue`)}
          />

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
                variant="danger"
                fullWidth
                onPress={() => setShowCancelForm(true)}
              />
            )
          ) : null}
        </View>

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
              {stop.canCancel ? (
                <Button
                  title={APP_STRINGS.orders.cancelStop}
                  variant="outline"
                  size="sm"
                  loading={isCancellingStop}
                  onPress={() => handleCancelStop(stop.id, stop.storeName)}
                />
              ) : null}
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
