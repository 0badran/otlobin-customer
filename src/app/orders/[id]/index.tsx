import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { OrderDetailActions } from '@/components/domain/order-detail/order-detail-actions';
import { OrderDetailHeader } from '@/components/domain/order-detail/order-detail-header';
import { OrderIssuesCard } from '@/components/domain/order-detail/order-issues-card';
import { OrderMetaCard } from '@/components/domain/order-detail/order-meta-card';
import { OrderReceiptRatingCard } from '@/components/domain/order-detail/order-receipt-rating-card';
import { OrderStatusBanner } from '@/components/domain/order-detail/order-status-banner';
import { OrderStopCard } from '@/components/domain/order-detail/order-stop-card';
import { OrderSummaryCard } from '@/components/domain/order-detail/order-summary-card';
import { TrackingDriverCard } from '@/components/domain/order-tracking/tracking-driver-card';
import { ResponsiveContainer } from '@/components/ui/responsive-container';
import { SectionHeader } from '@/components/ui/section-header';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS } from '@/constants/strings';
import {
  useCancelOrder,
  useConfirmOrderReceipt,
  useOrderDetail,
  useOrderIssues,
  useReorder,
} from '@/hooks/fetch-hooks/use-orders';
import { useOrderTrackingSocket } from '@/hooks/use-order-tracking-socket';
import { useResponsive } from '@/hooks/use-responsive';
import { useTheme } from '@/hooks/use-theme';
import { showDialog, showToast } from '@/stores/feedback-store';
import { ApiClientError, getArabicErrorMessage } from '@/utils/api-errors';
import { buildOrderStatusBannerConfig } from '@/utils/order-detail';
import { isEndedCustomerOrderStatus } from '@/utils/order-tracking';

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);
  const { push } = useRouter();
  const { colors, spacing } = useTheme();
  const { horizontalPadding, isLargeTablet } = useResponsive();

  const [cancelReason, setCancelReason] = useState('');
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  const { data, isLoading, error, refetch } = useOrderDetail(orderId);
  const { data: issuesData, refetch: refetchIssues } = useOrderIssues(orderId);

  const { mutateAsync: cancelOrder, isPending: isCancelling } =
    useCancelOrder(orderId);
  const { mutateAsync: confirmReceipt, isPending: isConfirming } =
    useConfirmOrderReceipt(orderId);
  const { mutateAsync: reorder, isPending: isReordering } = useReorder();

  const isEndedOrder = data
    ? isEndedCustomerOrderStatus(data.order.displayStatus)
    : false;
  useOrderTrackingSocket(orderId, Boolean(data) && !isEndedOrder);

  const handleRefresh = async () => {
    setIsManualRefreshing(true);
    try {
      await Promise.all([refetch(), refetchIssues()]);
    } finally {
      setIsManualRefreshing(false);
    }
  };

  if (isLoading) {
    return (
      <ThemedView style={styles.flex}>
        <Stack.Screen options={{ headerShown: false }} />
        <LoadingState />
      </ThemedView>
    );
  }

  if (error || !data) {
    return (
      <ThemedView style={styles.flex}>
        <Stack.Screen options={{ headerShown: false }} />
        <ErrorState message={getArabicErrorMessage(error)} onRetry={refetch} />
      </ThemedView>
    );
  }

  const { order, stops } = data;
  const issues = issuesData?.issues ?? [];
  const statusBannerConfig = buildOrderStatusBannerConfig(order, colors);

  const handleCancelOrder = async () => {
    try {
      await cancelOrder(cancelReason);
      setShowCancelForm(false);
      setCancelReason('');
      showToast({
        message: APP_STRINGS.orders.cancelOrderSuccess,
        tone: 'success',
      });
    } catch (err) {
      showToast({ message: getArabicErrorMessage(err), tone: 'danger' });
      if (err instanceof ApiClientError && err.code === 'SELF_CANCEL_LOCKED') {
        setShowCancelForm(false);
        setCancelReason('');
        void refetch();
      }
    }
  };

  const handleConfirmReceipt = async () => {
    try {
      await confirmReceipt();
      showToast({
        message: APP_STRINGS.orders.receiptConfirmedSuccess,
        tone: 'success',
      });
    } catch (err) {
      showToast({ message: getArabicErrorMessage(err), tone: 'danger' });
    }
  };

  const handleReorder = async () => {
    try {
      const res = await reorder(order.id);
      const summary =
        res.skipped.length > 0
          ? `تمت إضافة ${res.added.length} صنف للسلة. تم تخطي ${res.skipped.length} صنف:\n${res.skipped
              .map((s) => `• ${s.productName}: ${s.message}`)
              .join('\n')}`
          : `تمت إضافة ${res.added.length} صنف إلى السلة.`;
      showDialog({
        title: APP_STRINGS.orders.reorder,
        message: summary,
        tone: res.skipped.length > 0 ? 'warning' : 'success',
        actions: [
          { label: APP_STRINGS.common.close, variant: 'outline' },
          {
            label: APP_STRINGS.tabs.cart,
            variant: 'primary',
            onPress: () => push('/view-cart'),
          },
        ],
      });
    } catch (err) {
      showToast({ message: getArabicErrorMessage(err), tone: 'danger' });
    }
  };

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen options={{ headerShown: false }} />

      <OrderDetailHeader
        orderNumber={order.orderNumber}
        displayStatus={order.displayStatus}
      />

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingVertical: spacing.lg,
          paddingBottom: spacing.xxxl,
        }}
        refreshControl={
          <RefreshControl
            refreshing={isManualRefreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={colors.brand.primary}
          />
        }>
        <ResponsiveContainer
          variant={isLargeTablet ? 'wide' : 'reading'}
          style={isLargeTablet ? [styles.splitRow, { gap: spacing.xl }] : { gap: spacing.lg }}>
        <View style={[isLargeTablet ? styles.splitMain : null, { gap: spacing.lg }]}>
        <OrderStatusBanner config={statusBannerConfig} />

        <OrderMetaCard order={order} isEndedOrder={isEndedOrder} />

        {!isEndedOrder && data.driver ? (
          <TrackingDriverCard
            driver={{
              name: data.driver.name,
              phone: data.driver.phone,
              lastPosition: null,
            }}
          />
        ) : null}

        <View style={{ gap: spacing.sm }}>
          <SectionHeader
            title={APP_STRINGS.orders.storesAndProductsTitle}
            variant="subtitle"
            actionLabel={!isEndedOrder ? APP_STRINGS.orders.liveTracking : undefined}
            onAction={
              !isEndedOrder ? () => push(`/orders/${order.id}/tracking`) : undefined
            }
          />

          <View style={{ gap: spacing.sm }}>
            {stops.map((stop) => (
              <OrderStopCard key={stop.id} stop={stop} />
            ))}
          </View>
        </View>
        </View>

        <View style={[isLargeTablet ? styles.splitSide : null, { gap: spacing.lg }]}>
        <OrderSummaryCard order={order} />

        {order.displayStatus === 'delivered' ? (
          <OrderReceiptRatingCard
            customerConfirmedAt={order.customerConfirmedAt}
            isConfirming={isConfirming}
            onConfirmReceipt={() => void handleConfirmReceipt()}
            onSelectRating={(rating) =>
              push({
                pathname: '/orders/[id]/rate',
                params: { id: String(order.id), initialRating: String(rating) },
              })
            }
          />
        ) : null}

        <OrderIssuesCard issues={issues} />

        <OrderDetailActions
          isEndedOrder={isEndedOrder}
          canSelfCancel={order.canSelfCancel}
          isReordering={isReordering}
          isCancelling={isCancelling}
          showCancelForm={showCancelForm}
          cancelReason={cancelReason}
          onReorder={() => void handleReorder()}
          onReportIssue={() => push({ pathname: '/issues', params: { orderId: String(order.id) } })}
          onOpenCancelForm={() => setShowCancelForm(true)}
          onCloseCancelForm={() => setShowCancelForm(false)}
          onCancelReasonChange={setCancelReason}
          onConfirmCancel={() => void handleCancelOrder()}
        />
        </View>
        </ResponsiveContainer>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  splitMain: {
    flex: 1.25,
  },
  splitSide: {
    flex: 1,
    maxWidth: 420,
  },
});
