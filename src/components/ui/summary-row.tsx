import React from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ui/themed-text';
import { useTheme } from '@/hooks/use-theme';

export interface SummaryRowProps {
  label: string;
  value: string;
  tone?: 'secondary' | 'warning';
  emphasis?: boolean;
}

export function SummaryRow({
  label,
  value,
  tone = 'secondary',
  emphasis = false,
}: SummaryRowProps) {
  const { colors, spacing } = useTheme();

  if (emphasis) {
    return (
      <View
        style={[
          styles.row,
          {
            borderTopWidth: 1,
            borderTopColor: colors.border.subtle,
            paddingTop: spacing.md,
            marginTop: spacing.xs,
          },
        ]}>
        <ThemedText variant="subtitle">{label}</ThemedText>
        <ThemedText variant="h2" style={{ color: colors.brand.primary }}>
          {value}
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <ThemedText variant="body" color={tone}>
        {label}
      </ThemedText>
      <ThemedText variant="bodyMedium" color={tone === 'warning' ? 'warning' : 'primary'}>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
