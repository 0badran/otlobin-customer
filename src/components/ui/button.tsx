import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { ThemedText } from '@/components/ui/themed-text';
import { useTheme } from '@/hooks/use-theme';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends Omit<PressableProps, 'style'> {
  title: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  style,
  ...rest
}: ButtonProps) {
  const { colors, radius, spacing } = useTheme();
  const isDisabled = disabled || loading;

  const sizeStyles = (() => {
    switch (size) {
      case 'sm':
        return { minHeight: 38, paddingHorizontal: spacing.md, paddingVertical: spacing.xs };
      case 'lg':
        return { minHeight: 52, paddingHorizontal: spacing.xl, paddingVertical: spacing.md };
      default:
        return { minHeight: 46, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm };
    }
  })();

  const paletteStyle = (() => {
    switch (variant) {
      case 'secondary':
        return {
          bg: colors.brand.secondary,
          bgPressed: colors.brand.secondaryPressed,
          textColor: colors.brand.onSecondary,
          borderColor: colors.brand.secondary,
        };
      case 'outline':
        return {
          bg: colors.surface.raised,
          bgPressed: colors.surface.sunken,
          textColor: colors.text.primary,
          borderColor: colors.border.default,
        };
      case 'ghost':
        return {
          bg: 'transparent',
          bgPressed: colors.surface.sunken,
          textColor: colors.text.primary,
          borderColor: 'transparent',
        };
      case 'danger':
        return {
          bg: colors.status.danger,
          bgPressed: colors.status.danger,
          textColor: colors.status.onDanger,
          borderColor: colors.status.danger,
        };
      default:
        return {
          bg: colors.brand.primary,
          bgPressed: colors.brand.primaryPressed,
          textColor: colors.brand.onPrimary,
          borderColor: colors.brand.primary,
        };
    }
  })();

  return (
    <Pressable
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        sizeStyles,
        {
          backgroundColor: pressed && !isDisabled ? paletteStyle.bgPressed : paletteStyle.bg,
          borderColor: paletteStyle.borderColor,
          borderRadius: radius.full,
          gap: spacing.sm,
          opacity: isDisabled ? 0.55 : 1,
          alignSelf: fullWidth ? 'stretch' : 'auto',
        },
        style,
      ]}
      {...rest}>
      {loading ? (
        <ActivityIndicator size="small" color={paletteStyle.textColor} />
      ) : (
        <View style={[styles.content, { gap: spacing.sm }]}>
          {leftIcon}
          <ThemedText
            variant={size === 'sm' ? 'caption' : 'label'}
            style={{ color: paletteStyle.textColor }}>
            {title}
          </ThemedText>
          {rightIcon}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderCurve: 'continuous',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
