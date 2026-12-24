import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { ThemedText } from '@/components/ui/themed-text';
import {
  APP_STRINGS,
  SUBSTITUTION_PREFERENCE_OPTIONS,
} from '@/constants/strings';
import { useTheme } from '@/hooks/use-theme';
import type { CustomerOrder } from '@/types/api/otlobin';
import { formatDateTimeArabic } from '@/utils/formatters';

interface OrderMetaCardProps {
  order: CustomerOrder;
  isEndedOrder: boolean;
}

export function OrderMetaCard({ order, isEndedOrder }: OrderMetaCardProps) {
  const { colors, spacing } = useTheme();
  const substitutionLabel = SUBSTITUTION_PREFERENCE_OPTIONS.find(
    (option) => option.value === order.substitutionPreference
  )?.label;

  const addressLine = `${order.addressSnapshot.label}: ${order.addressSnapshot.areaNameAr} — ${order.addressSnapshot.street}`;

  return (
    <Card padding="md" style={{ gap: spacing.sm }}>
      <View style={[styles.row, { gap: spacing.sm }]}>
        <Ionicons name="location-outline" size={16} color={colors.text.muted} />
        <ThemedText variant="caption" color="secondary" style={styles.flex}>
          {addressLine}
        </ThemedText>
      </View>

      <View style={[styles.row, { gap: spacing.sm }]}>
        <Ionicons name="calendar-outline" size={16} color={colors.text.muted} />
        <ThemedText variant="caption" color="secondary" style={styles.flex}>
          {`${APP_STRINGS.orders.orderedAtLabel}: ${formatDateTimeArabic(order.createdAt)}`}
        </ThemedText>
      </View>

      {!isEndedOrder && order.estimatedDeliveryAt ? (
        <View style={[styles.row, { gap: spacing.sm }]}>
          <Ionicons name="time-outline" size={16} color={colors.text.muted} />
          <ThemedText variant="caption" color="secondary" style={styles.flex}>
            {`${APP_STRINGS.store.estimatedDelivery}: ${formatDateTimeArabic(
              order.estimatedDeliveryAt
            )}`}
          </ThemedText>
        </View>
      ) : null}

      {order.displayStatus === 'delivered' && order.deliveredAt ? (
        <View style={[styles.row, { gap: spacing.sm }]}>
          <Ionicons
            name="checkmark-circle-outline"
            size={16}
            color={colors.status.success}
          />
          <ThemedText variant="caption" color="success" style={styles.flex}>
            {`${APP_STRINGS.orders.deliveredAtPrefix} ${formatDateTimeArabic(
              order.deliveredAt
            )}`}
          </ThemedText>
        </View>
      ) : null}

      {!isEndedOrder && substitutionLabel ? (
        <View style={[styles.row, { gap: spacing.sm }]}>
          <Ionicons
            name="swap-horizontal-outline"
            size={16}
            color={colors.text.muted}
          />
          <ThemedText variant="caption" color="secondary" style={styles.flex}>
            {`${APP_STRINGS.checkout.substitutionSectionTitle}: ${substitutionLabel}`}
          </ThemedText>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  flex: {
    flex: 1,
  },
});
