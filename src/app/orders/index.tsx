import { FlashList } from "@shopify/flash-list";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { AuthGateCard } from "@/components/domain/auth-gate-card";
import { OrderListCard } from "@/components/domain/order-list/order-list-card";
import { OrdersHeader } from "@/components/domain/order-list/orders-header";
import { FilterChip } from "@/components/ui/filter-chip";
import { ResponsiveContainer } from "@/components/ui/responsive-container";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { ThemedView } from "@/components/ui/themed-view";
import { APP_STRINGS, ORDER_FILTER_LABELS } from "@/constants/strings";
import { useAuth } from "@/contexts/auth-context";
import { useCustomerMe } from "@/hooks/fetch-hooks/use-customer";
import { useOrdersInfinite, useReorder } from "@/hooks/fetch-hooks/use-orders";
import { useResponsive } from "@/hooks/use-responsive";
import { useTheme } from "@/hooks/use-theme";
import { showDialog, showToast } from "@/stores/feedback-store";
import type { CustomerOrderFilter, CustomerOrderListItem } from "@/types/api";
import { getArabicErrorMessage } from "@/utils/api-errors";
import { formatDateTimeArabic } from "@/utils/formatters";

const STATUS_FILTERS: (CustomerOrderFilter | null)[] = [
  null,
  "active",
  "completed",
  "cancelled",
];

export default function OrdersScreen() {
  const { push } = useRouter();
  const { colors, layout, spacing } = useTheme();
  const { width, horizontalPadding, ordersColumns } = useResponsive();
  const sideMargin = Math.max(0, (width - layout.maxContentWidth) / 2);
  const effectivePaddingX = sideMargin + horizontalPadding;
  const gridGap = ordersColumns > 1 ? spacing.md / 2 : 0;
  const { isAuthenticated } = useAuth();
  const [statusFilter, setStatusFilter] = useState<CustomerOrderFilter | null>(
    null,
  );

  const { data: meData } = useCustomerMe();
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

  const orders = useMemo(
    () => data?.pages.flatMap((p) => p.orders) ?? [],
    [data],
  );

  const headerCount = useMemo(() => {
    if (!isAuthenticated || isLoading || error) {
      return null;
    }
    if (statusFilter === null) {
      return (
        meData?.customer.ordersCount ?? (!hasNextPage ? orders.length : null)
      );
    }
    return !hasNextPage ? orders.length : null;
  }, [
    error,
    hasNextPage,
    isAuthenticated,
    isLoading,
    meData?.customer.ordersCount,
    orders.length,
    statusFilter,
  ]);

  const handleReorder = async (orderId: number) => {
    try {
      const res = await reorder(orderId);
      const summary =
        res.skipped.length > 0
          ? `ضفنا ${res.added.length} صنف للسلة. وفيه ${res.skipped.length} صنف متضافوش:\n${res.skipped
              .map((s) => `• ${s.productName}: ${s.message}`)
              .join("\n")}`
          : `ضفنا ${res.added.length} صنف للسلة.`;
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

  const handleShowCancelReason = (order: CustomerOrderListItem) => {
    const parts: string[] = [];
    if (order.cancelReason?.trim()) {
      parts.push(order.cancelReason.trim());
    }
    if (order.cancelledAt) {
      parts.push(
        `${APP_STRINGS.orders.cancelledAtPrefix} ${formatDateTimeArabic(
          order.cancelledAt,
        )}`,
      );
    }

    showDialog({
      title: APP_STRINGS.orders.cancelReasonDialogTitle,
      message: parts.join("\n"),
      tone: "danger",
      actions: [
        { label: APP_STRINGS.common.close, variant: "outline" },
        {
          label: APP_STRINGS.orders.detailsShort,
          variant: "primary",
          onPress: () => push(`/orders/${order.id}`),
        },
      ],
    });
  };

  if (!isAuthenticated) {
    return (
      <ThemedView style={styles.flex}>
        <OrdersHeader count={null} />
        <AuthGateCard />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.flex}>
      <OrdersHeader count={headerCount} />

      <View
        style={[
          styles.filterBar,
          {
            backgroundColor: colors.surface.raised,
            borderBottomColor: colors.border.subtle,
            paddingHorizontal: horizontalPadding,
            paddingVertical: spacing.md,
          },
        ]}
      >
        <ResponsiveContainer variant="wide">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.sm }}
          >
            {STATUS_FILTERS.map((status) => (
              <FilterChip
                key={status ?? "all"}
                label={
                  status ? ORDER_FILTER_LABELS[status] : APP_STRINGS.common.all
                }
                active={statusFilter === status}
                onPress={() => setStatusFilter(status)}
                inactiveSurface="default"
                size="md"
              />
            ))}
          </ScrollView>
        </ResponsiveContainer>
      </View>

      <ThemedView style={styles.flex}>
        {isLoading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState
            message={getArabicErrorMessage(error)}
            onRetry={refetch}
          />
        ) : (
          <FlashList
            key={`orders-cols-${ordersColumns}`}
            data={orders}
            numColumns={ordersColumns}
            keyExtractor={(item) => String(item.id)}
            maintainVisibleContentPosition={{ disabled: true }}
            contentInsetAdjustmentBehavior="never"
            automaticallyAdjustContentInsets={false}
            contentContainerStyle={{
              paddingHorizontal: effectivePaddingX - gridGap,
              paddingVertical: spacing.lg,
              paddingBottom: spacing.xxxl + 40,
            }}
            ItemSeparatorComponent={() => (
              <View style={{ height: spacing.md }} />
            )}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={() => void refetch()}
                tintColor={colors.brand.primary}
              />
            }
            onEndReached={() => {
              if (hasNextPage && !isFetchingNextPage) {
                void fetchNextPage();
              }
            }}
            onEndReachedThreshold={0.4}
            renderItem={({ item }) => (
              <View
                style={
                  ordersColumns > 1
                    ? { flex: 1, paddingHorizontal: gridGap }
                    : undefined
                }
              >
                <OrderListCard
                  order={item}
                  isReordering={isReordering && reorderingOrderId === item.id}
                  isReorderDisabled={
                    isReordering && reorderingOrderId !== item.id
                  }
                  onPressDetails={() => push(`/orders/${item.id}`)}
                  onPressTrack={() => push(`/orders/${item.id}/tracking`)}
                  onPressReorder={() => void handleReorder(item.id)}
                  onPressCancelReason={() => handleShowCancelReason(item)}
                />
              </View>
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
  filterBar: {
    borderBottomWidth: 1,
  },
});
