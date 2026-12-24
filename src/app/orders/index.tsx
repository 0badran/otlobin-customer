import { FlashList } from '@shopify/flash-list';
import { Stack, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { AuthGateCard } from '@/components/domain/auth-gate-card';
import { OrderStatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FilterChip } from '@/components/ui/filter-chip';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS, DISPLAY_STATUS_LABELS } from '@/constants/strings';
import { useAuth } from '@/contexts/auth-context';
import { useOrdersInfinite, useReorder } from '@/hooks/fetch-hooks/use-orders';
import { useTheme } from '@/hooks/use-theme';
import { showDialog, showToast } from '@/stores/feedback-store';
import type { CustomerDisplayStatus } from '@/types/api/otlobin';
import { getArabicErrorMessage } from '@/utils/api-errors';
import { formatDateTimeArabic, formatPricePiasters } from '@/utils/formatters';
import { isEndedCustomerOrderStatus } from '@/utils/order-tracking';

const STATUS_FILTERS: (CustomerDisplayStatus | null)[] = [
  null,
  'action_required',
  'preparing_order',
  'out_for_delivery',
  'delivered',
  'returning',
  'returned',
  'cancelled',
];

export default function OrdersScreen() {
  const { push } = useRouter();
  const { colors, spacing } = useTheme();
  const { isAuthenticated } = useAuth();
  const [statusFilter, setStatusFilter] = useState<CustomerDisplayStatus | null>(null);

  const {
    data,
    isLoading,
    error,
    refetch,
    isRefetching,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useOrdersInfinite(statusFilter);
  const {
    mutateAsync: reorder,
    isPending: isReordering,
    variables: reorderingOrderId,
  } = useReorder();

  const orders = useMemo(() => data?.pages.flatMap((p) => p.orders) ?? [], [data]);

  const handleReorder = async (orderId: number) => {
    try {
      const res = await reorder(orderId);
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

  if (!isAuthenticated) {
    return (
      <ThemedView style={styles.flex}>
        <Stack.Screen options={{ title: APP_STRINGS.orders.title }} />
        <AuthGateCard />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen options={{ title: APP_STRINGS.orders.title }} />

      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surface.raised,
            borderBottomColor: colors.border.subtle,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
          },
        ]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.sm }}>
          {STATUS_FILTERS.map((status) => (
            <FilterChip
              key={status ?? 'all'}
              label={status ? DISPLAY_STATUS_LABELS[status] : APP_STRINGS.common.all}
              active={statusFilter === status}
              onPress={() => setStatusFilter(status)}
              inactiveSurface="default"
            />
          ))}
        </ScrollView>
      </View>

      <ThemedView style={styles.flex}>
        {isLoading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={getArabicErrorMessage(error)} onRetry={refetch} />
        ) : (
          <FlashList
            data={orders}
            keyExtractor={(item) => String(item.id)}
            maintainVisibleContentPosition={{ disabled: true }}
            contentInsetAdjustmentBehavior="never"
            automaticallyAdjustContentInsets={false}
            contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxxl + 40 }}
            ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={() => void refetch()}
                tintColor={colors.brand.secondary}
              />
            }
            onEndReached={() => {
              if (hasNextPage && !isFetchingNextPage) {
                void fetchNextPage();
              }
            }}
            onEndReachedThreshold={0.4}
            renderItem={({ item }) => (
              <Pressable onPress={() => push(`/orders/${item.id}`)}>
                <Card elevated style={{ gap: spacing.sm }}>
                  <View style={styles.rowBetween}>
                    <ThemedText variant="subtitle">{`${APP_STRINGS.orders.orderNumberPrefix} ${item.orderNumber}`}</ThemedText>
                    <OrderStatusBadge status={item.displayStatus} />
                  </View>

                  <View style={styles.rowBetween}>
                    <ThemedText variant="caption" color="muted">
                      {item.stopsCount === 1
                        ? APP_STRINGS.orders.singleStop
                        : `${item.stopsCount} ${APP_STRINGS.orders.stopsCountSuffix}`}
                      {` • ${item.addressSnapshot.areaNameAr}`}
                    </ThemedText>
                    <ThemedText variant="price">
                      {formatPricePiasters(item.totalCustomerDuePiasters)}
                    </ThemedText>
                  </View>

                  <View style={[styles.rowBetween, { gap: spacing.sm }]}>
                    <ThemedText variant="small" color="muted" style={styles.flex}>
                      {formatDateTimeArabic(item.createdAt)}
                    </ThemedText>
                    {isEndedCustomerOrderStatus(item.displayStatus) ? (
                      <Button
                        title={APP_STRINGS.orders.reorder}
                        variant="outline"
                        size="sm"
                        loading={isReordering && reorderingOrderId === item.id}
                        disabled={isReordering && reorderingOrderId !== item.id}
                        onPress={(e) => {
                          e.stopPropagation?.();
                          void handleReorder(item.id);
                        }}
                      />
                    ) : null}
                  </View>
                </Card>
              </Pressable>
            )}
            ListEmptyComponent={
              <EmptyState
                icon="receipt-outline"
                title={APP_STRINGS.orders.emptyTitle}
                subtitle={APP_STRINGS.orders.emptySubtitle}
              />
            }
          />
        )}
      </ThemedView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    borderBottomWidth: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
