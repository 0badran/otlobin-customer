import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { APP_STRINGS } from '@/constants/strings';
import { useTheme } from '@/hooks/use-theme';

export interface CloseButtonProps {
  onPress: () => void;
  size?: number;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function CloseButton({
  onPress,
  size = 36,
  accessibilityLabel = APP_STRINGS.common.close,
  style,
}: CloseButtonProps) {
  const { colors, radius } = useTheme();
  const iconSize = Math.round(size * 0.56);

  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.button,
        {
          width: size,
          height: size,
          backgroundColor: pressed ? colors.border.subtle : colors.surface.sunken,
          borderColor: colors.border.default,
          borderRadius: radius.full,
        },
        style,
      ]}>
      <Ionicons name="close" size={iconSize} color={colors.text.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
