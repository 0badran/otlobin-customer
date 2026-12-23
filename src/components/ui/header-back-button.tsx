import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet } from 'react-native';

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
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: pressed ? colors.border.subtle : colors.surface.sunken,
          borderRadius: radius.full,
        },
      ]}>
      <Ionicons name="chevron-forward" size={20} color={colors.text.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
