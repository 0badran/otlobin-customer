import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ui/themed-text';
import { APP_STRINGS } from '@/constants/strings';
import { useTheme } from '@/hooks/use-theme';

export interface QuantityStepperProps {
  quantity: number;
  onDecrement: () => void;
  onIncrement: () => void;
  showTrashAtMin?: boolean;
  plusVariant?: 'neutral' | 'primary' | 'soft';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  stopPropagation?: boolean;
}

export function QuantityStepper({
  quantity,
  onDecrement,
  onIncrement,
  showTrashAtMin = true,
  plusVariant = 'neutral',
  size = 'md',
  disabled = false,
  stopPropagation = false,
}: QuantityStepperProps) {
  const { colors, radius, spacing } = useTheme();
  const isTrash = showTrashAtMin && quantity <= 1;

  const dims = (() => {
    switch (size) {
      case 'sm':
        return { btn: 28, icon: 14, gap: spacing.xxs, textVariant: 'small' as const, minWidth: 18 };
      case 'lg':
        return { btn: 36, icon: 18, gap: spacing.md, textVariant: 'title' as const, minWidth: 24 };
      default:
        return { btn: 32, icon: 16, gap: spacing.sm, textVariant: 'label' as const, minWidth: 20 };
    }
  })();

  const plusColors = (() => {
    switch (plusVariant) {
      case 'primary':
        return { bg: colors.brand.primary, fg: colors.brand.onPrimary };
      case 'soft':
        return { bg: colors.brand.primarySoft, fg: colors.brand.onPrimarySoft };
      default:
        return { bg: colors.surface.sunken, fg: colors.text.primary };
    }
  })();

  return (
    <View style={[styles.row, { gap: dims.gap }]}>
      <Pressable
        disabled={disabled}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={isTrash ? APP_STRINGS.common.delete : APP_STRINGS.product.quantityLabel}
        onPress={(e) => {
          if (stopPropagation) e.stopPropagation();
          onDecrement();
        }}
        style={({ pressed }) => [
          styles.btn,
          {
            width: dims.btn,
            height: dims.btn,
            backgroundColor: colors.surface.sunken,
            borderRadius: radius.full,
            opacity: disabled ? 0.5 : pressed ? 0.75 : 1,
          },
        ]}>
        <Ionicons
          name={isTrash ? 'trash-outline' : 'remove'}
          size={dims.icon}
          color={isTrash ? colors.status.danger : colors.text.primary}
        />
      </Pressable>

      <ThemedText variant={dims.textVariant} style={{ minWidth: dims.minWidth, textAlign: 'center' }}>
        {quantity}
      </ThemedText>

      <Pressable
        disabled={disabled}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={APP_STRINGS.store.addToCart}
        onPress={(e) => {
          if (stopPropagation) e.stopPropagation();
          onIncrement();
        }}
        style={({ pressed }) => [
          styles.btn,
          {
            width: dims.btn,
            height: dims.btn,
            backgroundColor: plusColors.bg,
            borderRadius: radius.full,
            opacity: disabled ? 0.5 : pressed ? 0.75 : 1,
          },
        ]}>
        <Ionicons name="add" size={dims.icon} color={plusColors.fg} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  btn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
