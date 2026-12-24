import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { APP_STRINGS } from '@/constants/strings';
import { useTheme } from '@/hooks/use-theme';

export function HeaderBackButton() {
  const { back, canGoBack, replace } = useRouter();
  const { colors, radius } = useTheme();

  const handlePress = () => {
    if (canGoBack()) {
      back();
    } else {
      replace('/(tabs)');
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={APP_STRINGS.common.back}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: pressed ? colors.border.subtle : colors.surface.subtle,
          borderColor: colors.border.default,
          borderRadius: radius.full,
        },
      ]}>
      <Ionicons name="arrow-forward" size={20} color={colors.text.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
});
