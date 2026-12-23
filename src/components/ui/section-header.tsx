import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ui/themed-text';
import { useTheme } from '@/hooks/use-theme';

export interface SectionHeaderProps {
  title: string;
  variant?: 'title' | 'subtitle';
  actionLabel?: string;
  onAction?: () => void;
  rightSlot?: React.ReactNode;
}

export function SectionHeader({
  title,
  variant = 'title',
  actionLabel,
  onAction,
  rightSlot,
}: SectionHeaderProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      <ThemedText variant={variant}>{title}</ThemedText>
      {rightSlot ??
        (actionLabel && onAction ? (
          <Pressable onPress={onAction} hitSlop={8}>
            <ThemedText variant="label" style={{ color: colors.brand.primary }}>
              {actionLabel}
            </ThemedText>
          </Pressable>
        ) : null)}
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
