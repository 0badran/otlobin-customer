import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

export interface CardProps extends ViewProps {
  elevated?: boolean;
  subtle?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export function Card({
  elevated = false,
  subtle = false,
  padding = 'lg',
  style,
  children,
  ...rest
}: CardProps) {
  const { colors, radius, spacing, shadows } = useTheme();

  const padValue =
    padding === 'none'
      ? 0
      : padding === 'sm'
        ? spacing.sm
        : padding === 'md'
          ? spacing.md
          : spacing.lg;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: subtle ? colors.surface.subtle : colors.surface.raised,
          borderColor: colors.border.default,
          borderRadius: radius.lg,
          padding: padValue,
          boxShadow: elevated ? shadows.sm : shadows.none,
        },
        style,
      ]}
      {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderCurve: 'continuous',
  },
});
