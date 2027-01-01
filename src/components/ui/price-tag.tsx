import React from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ui/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { formatPricePiasters } from '@/utils/formatters';

export interface PriceTagProps {
  pricePiasters: number | null | undefined;
  originalPricePiasters?: number | null;
  layout?: 'row' | 'column';
  variant?: 'price' | 'subtitle' | 'h2';
  align?: 'start' | 'end';
}

export function PriceTag({
  pricePiasters,
  originalPricePiasters,
  layout = 'row',
  variant = 'price',
  align = 'start',
}: PriceTagProps) {
  const { colors, spacing } = useTheme();
  const hasDiscount =
    pricePiasters !== null &&
    pricePiasters !== undefined &&
    originalPricePiasters !== null &&
    originalPricePiasters !== undefined &&
    originalPricePiasters > pricePiasters;

  return (
    <View
      style={[
        layout === 'column' ? styles.column : styles.row,
        layout === 'column'
          ? { alignItems: align === 'end' ? 'flex-end' : 'flex-start' }
          : { gap: spacing.xs },
      ]}>
      <ThemedText
        variant={variant}
        style={{ color: colors.brand.primary }}
        numberOfLines={1}>
        {formatPricePiasters(pricePiasters)}
      </ThemedText>
      {hasDiscount ? (
        <ThemedText
          variant="small"
          color="muted"
          style={styles.strikethrough}
          numberOfLines={1}>
          {formatPricePiasters(originalPricePiasters)}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    flexShrink: 1,
  },
  column: {
    flexShrink: 1,
  },
  strikethrough: {
    textDecorationLine: 'line-through',
  },
});
