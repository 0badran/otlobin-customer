import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { OrderStatusBadge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS, DISPLAY_STATUS_LABELS } from '@/constants/strings';
import { useOrderTracking } from '@/hooks/fetch-hooks/use-orders';
import { useTheme } from '@/hooks/use-theme';
import { getArabicErrorMessage } from '@/utils/api-errors';
import { formatDateTimeArabic } from '@/utils/formatters';

export default function OrderTrackingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);
  const { colors, radius, spacing } = useTheme();

  const { data, isLoading, error, refetch } = useOrderTracking(orderId);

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

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen options={{ title: APP_STRINGS.orders.trackingTitle }} />

      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>
        <Card elevated style={{ gap: spacing.sm }}>
          <View style={styles.rowBetween}>
            <ThemedText variant="h2">{data.order.orderNumber}</ThemedText>
            <OrderStatusBadge status={data.order.displayStatus} />
          </View>
          {data.order.estimatedDeliveryAt ? (
            <ThemedText variant="caption" color="secondary">
              {`التوصيل المتوقع: ${formatDateTimeArabic(data.order.estimatedDeliveryAt)}`}
            </ThemedText>
          ) : null}
        </Card>

        <Card subtle style={{ gap: spacing.sm }}>
          <ThemedText variant="subtitle">{APP_STRINGS.orders.driverTitle}</ThemedText>
          {data.driver ? (
            <>
              <View style={[styles.row, { gap: spacing.sm }]}>
                <Ionicons name="bicycle-outline" size={20} color={colors.brand.onPrimarySoft} />
                <ThemedText variant="bodyMedium">{data.driver.name}</ThemedText>
              </View>
              {data.driver.lastPosition ? (
                <ThemedText variant="small" color="secondary">
                  {`${APP_STRINGS.orders.driverLocationUpdated} (${data.driver.lastPosition.lat.toFixed(
                    5
                  )}, ${data.driver.lastPosition.lng.toFixed(5)})`}
                  {data.driver.lastPosition.updatedAt
                    ? ` • ${formatDateTimeArabic(data.driver.lastPosition.updatedAt)}`
                    : ''}
                </ThemedText>
              ) : null}
            </>
          ) : (
            <ThemedText variant="caption" color="muted">
              {APP_STRINGS.orders.noDriverYet}
            </ThemedText>
          )}
        </Card>

        <Card elevated style={{ gap: spacing.md }}>
          <ThemedText variant="subtitle">{APP_STRINGS.orders.timelineTitle}</ThemedText>
          {data.timeline.length === 0 ? (
            <ThemedText variant="caption" color="muted">
              {DISPLAY_STATUS_LABELS[data.order.displayStatus]}
            </ThemedText>
          ) : (
            data.timeline.map((entry, idx) => (
              <View key={`${entry.displayStatus}-${idx}`} style={[styles.row, { gap: spacing.md }]}>
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: colors.brand.secondary, borderRadius: radius.full },
                  ]}
                />
                <View style={{ flex: 1 }}>
                  <ThemedText variant="bodyMedium">
                    {DISPLAY_STATUS_LABELS[entry.displayStatus]}
                  </ThemedText>
                  <ThemedText variant="small" color="muted">
                    {formatDateTimeArabic(entry.at)}
                  </ThemedText>
                </View>
              </View>
            ))
          )}
        </Card>
      </ScrollView>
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 10,
    height: 10,
  },
});
