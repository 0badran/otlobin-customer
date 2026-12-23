import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { API_BASE_URL } from '@/services/api/client';
import { resolveImageUrl } from '@/utils/formatters';

export interface MediaThumbProps {
  url: string | null | undefined;
  size?: number;
  aspectRatio?: number;
  borderRadius?: number;
  bordered?: boolean;
  fallbackIcon?: keyof typeof Ionicons.glyphMap;
  fallbackIconSize?: number;
  fallbackIconColor?: string;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

export function MediaThumb({
  url,
  size,
  aspectRatio,
  borderRadius,
  bordered = false,
  fallbackIcon = 'basket-outline',
  fallbackIconSize = 24,
  fallbackIconColor,
  style,
  children,
}: MediaThumbProps) {
  const { colors, radius } = useTheme();
  const imageUri = resolveImageUrl(url, API_BASE_URL);

  return (
    <View
      style={[
        styles.box,
        size !== undefined ? { width: size, height: size } : { width: '100%' },
        aspectRatio !== undefined ? { aspectRatio } : null,
        bordered
          ? { borderWidth: 1, borderColor: colors.border.subtle }
          : null,
        {
          backgroundColor: colors.surface.sunken,
          borderRadius: borderRadius ?? radius.md,
        },
        style,
      ]}>
      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          style={styles.image}
          contentFit="cover"
          transition={150}
        />
      ) : (
        <Ionicons
          name={fallbackIcon}
          size={fallbackIconSize}
          color={fallbackIconColor ?? colors.text.muted}
        />
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
