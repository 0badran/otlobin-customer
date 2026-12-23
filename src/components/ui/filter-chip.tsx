import React from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/ui/themed-text';
import { useTheme } from '@/hooks/use-theme';

export interface FilterChipProps {
  label: string;
  active: boolean;
  onPress: () => void;
  inactiveSurface?: 'raised' | 'default';
  inactiveTextColor?: 'primary' | 'secondary';
  size?: 'sm' | 'md';
}

export function FilterChip({
  label,
  active,
  onPress,
  inactiveSurface = 'raised',
  inactiveTextColor = 'primary',
  size = 'sm',
}: FilterChipProps) {
  const { colors, radius, spacing } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: active
            ? colors.brand.primary
            : inactiveSurface === 'default'
              ? colors.surface.default
              : colors.surface.raised,
          borderColor: active ? colors.brand.primaryPressed : colors.border.default,
          borderRadius: radius.full,
          paddingHorizontal: size === 'md' ? spacing.lg : spacing.md,
          paddingVertical: size === 'md' ? spacing.sm : spacing.xs,
          minHeight: size === 'md' ? 36 : 34,
        },
      ]}>
      <ThemedText variant="small" color={active ? 'onPrimary' : inactiveTextColor}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderWidth: 1,
    borderCurve: 'continuous',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
