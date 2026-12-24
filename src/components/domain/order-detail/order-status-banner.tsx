import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ui/themed-text';
import { useTheme } from '@/hooks/use-theme';
import type { OrderStatusBannerConfig } from '@/utils/order-detail';

interface OrderStatusBannerProps {
  config: OrderStatusBannerConfig | null;
}

export function OrderStatusBanner({ config }: OrderStatusBannerProps) {
  const { radius, spacing } = useTheme();

  if (!config) {
    return null;
  }

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: config.bg,
          borderColor: config.border,
          borderRadius: radius.lg,
          padding: spacing.md,
          gap: spacing.sm,
        },
      ]}>
      <Ionicons name={config.icon} size={22} color={config.accent} style={styles.icon} />
      <View style={styles.textStack}>
        <ThemedText variant="label" style={{ color: config.accent }}>
          {config.title}
        </ThemedText>
        {config.lines.map((line, index) => (
          <ThemedText
            key={`${index}-${line}`}
            variant="caption"
            style={{ color: config.accent }}>
            {line}
          </ThemedText>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderCurve: 'continuous',
  },
  icon: {
    marginTop: 2,
  },
  textStack: {
    flex: 1,
    gap: 2,
  },
});
