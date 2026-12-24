import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { SummaryRow } from '@/components/ui/summary-row';
import { ThemedText } from '@/components/ui/themed-text';
import { APP_STRINGS } from '@/constants/strings';
import { useTheme } from '@/hooks/use-theme';
import type { CustomerOrder } from '@/types/api/otlobin';
import { formatPricePiasters } from '@/utils/formatters';
import { formatDeliveryFeeWithStopsLabel } from '@/utils/order-detail';

interface OrderSummaryCardProps {
  order: CustomerOrder;
}

export function OrderSummaryCard({ order }: OrderSummaryCardProps) {
  const { spacing } = useTheme();
  const totalDeliveryFee =
    order.baseDeliveryFeePiasters + order.extraStopsFeePiasters;

  return (
    <Card subtle padding="md" style={{ gap: spacing.sm }}>
      <View style={styles.rowBetween}>
        <ThemedText variant="body" color="secondary">
          {APP_STRINGS.checkout.paymentMethodTitle}
        </ThemedText>
        <Badge label={APP_STRINGS.orders.codBadgeLabel} tone="success" />
      </View>

      <SummaryRow
        label={APP_STRINGS.cart.subtotal}
        value={formatPricePiasters(order.subtotalPiasters)}
      />

      <SummaryRow
        label={formatDeliveryFeeWithStopsLabel(order.stopsCount)}
        value={formatPricePiasters(totalDeliveryFee)}
      />

      {order.appliedDebtPiasters > 0 ? (
        <SummaryRow
          label={APP_STRINGS.cart.appliedDebt}
          value={formatPricePiasters(order.appliedDebtPiasters)}
          tone="warning"
        />
      ) : null}

      <SummaryRow
        label={APP_STRINGS.orders.totalRequired}
        value={formatPricePiasters(order.totalCustomerDuePiasters)}
        emphasis
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
