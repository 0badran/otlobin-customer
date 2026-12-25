import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { TrackingDriverCard } from '@/components/domain/order-tracking/tracking-driver-card';
import { TrackingHeader } from '@/components/domain/order-tracking/tracking-header';
import { TrackingHeroCard } from '@/components/domain/order-tracking/tracking-hero-card';
import { TrackingTimelineCard } from '@/components/domain/order-tracking/tracking-timeline-card';
import { Button } from '@/components/ui/button';
import { ResponsiveContainer } from '@/components/ui/responsive-container';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS } from '@/constants/strings';
import { useOrderDetail, useOrderTracking } from '@/hooks/fetch-hooks/use-orders';
import { useOrderTrackingSocket } from '@/hooks/use-order-tracking-socket';
import { useResponsive } from '@/hooks/use-responsive';
import { useTheme } from '@/hooks/use-theme';
import { getArabicErrorMessage } from '@/utils/api-errors';
import {
  buildTimelineTimeMap,
  buildTrackingAddressLine,
  buildTrackingHeroConfig,
  buildTrackingStoreNamesLine,
  buildTrackingTimelineSteps,
  isEndedCustomerOrderStatus,
} from '@/utils/order-tracking';

export default function OrderTrackingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);
  const { replace } = useRouter();
  const { colors, spacing } = useTheme();
  const { horizontalPadding, isLargeTablet } = useResponsive();
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  const { data, isLoading, error, refetch } = useOrderTracking(orderId);
  const { data: orderDetail, refetch: refetchDetail } = useOrderDetail(orderId);

  const isEnded = data ? isEndedCustomerOrderStatus(data.order.displayStatus) : false;
  useOrderTrackingSocket(orderId, Boolean(data) && !isEnded);

  const handleRefresh = async () => {
    setIsManualRefreshing(true);
    try {
      await Promise.all([refetch(), refetchDetail()]);
    } finally {
      setIsManualRefreshing(false);
    }
  };

  const timeline = data?.timeline;
  const addressSnapshot = orderDetail?.order.addressSnapshot;
  const stops = orderDetail?.stops;

  const timelineTimeByStatus = useMemo(
    () => buildTimelineTimeMap(timeline),
    [timeline]
  );

  const addressLine = useMemo(
    () => buildTrackingAddressLine(addressSnapshot),
    [addressSnapshot]
  );

  const storeNamesLine = useMemo(
    () => buildTrackingStoreNamesLine(stops),
    [stops]
  );

  const steps = useMemo(
    () =>
      buildTrackingTimelineSteps({
        trackingData: data,
        orderDetail,
        storeNamesLine,
        timelineTimeByStatus,
      }),
    [data, orderDetail, storeNamesLine, timelineTimeByStatus]
  );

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

  const { order, driver, trackingMetrics } = data;
  const heroConfig = buildTrackingHeroConfig({
    order,
    trackingMetrics,
    colors,
  });

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen options={{ headerShown: false }} />

      <TrackingHeader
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
          <View style={[isLargeTablet ? styles.splitCol : null, { gap: spacing.lg }]}>
            <TrackingHeroCard config={heroConfig} addressLine={addressLine} />

            <TrackingDriverCard driver={driver} />

            {isLargeTablet ? (
              <Button
                title={APP_STRINGS.orders.backToShopping}
                variant="primary"
                size="lg"
                fullWidth
                onPress={() => replace('/(tabs)')}
              />
            ) : null}
          </View>

          <View style={[isLargeTablet ? styles.splitCol : null, { gap: spacing.lg }]}>
            <TrackingTimelineCard steps={steps} />

            {!isLargeTablet ? (
              <Button
                title={APP_STRINGS.orders.backToShopping}
                variant="primary"
                size="lg"
                fullWidth
                onPress={() => replace('/(tabs)')}
              />
            ) : null}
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
  splitCol: {
    flex: 1,
  },
});
