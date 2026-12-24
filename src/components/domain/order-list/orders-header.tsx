import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HeaderBackButton } from '@/components/ui/header-back-button';
import { ThemedText } from '@/components/ui/themed-text';
import { APP_STRINGS } from '@/constants/strings';
import { useTheme } from '@/hooks/use-theme';
import { formatOrdersCount } from '@/utils/order-list';

interface OrdersHeaderProps {
  count: number | null;
}

export function OrdersHeader({ count }: OrdersHeaderProps) {
  const { colors, spacing } = useTheme();

  return (
    <SafeAreaView
      edges={['top']}
      style={{
        backgroundColor: colors.surface.raised,
        borderBottomWidth: 1,
        borderBottomColor: colors.border.subtle,
      }}>
      <View
        style={[
          styles.rowBetween,
          {
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
            gap: spacing.md,
          },
        ]}>
        <View style={[styles.row, { gap: spacing.md, flex: 1 }]}>
          <HeaderBackButton />
          <ThemedText variant="title">{APP_STRINGS.orders.title}</ThemedText>
        </View>

        {count !== null ? (
          <ThemedText variant="small" color="muted">
            {formatOrdersCount(count)}
          </ThemedText>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
