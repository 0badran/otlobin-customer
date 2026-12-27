import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ui/themed-text';
import { useTheme } from '@/hooks/use-theme';

/**
 * Circular brand icon avatar using assets/images/icon.png for the Home header.
 */
export function BrandAvatar({ size = 42 }: { size?: number }) {
  const { colors, radius } = useTheme();
  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: radius.full,
          borderColor: colors.border.brand,
          backgroundColor: colors.surface.raised,
        },
      ]}>
      <Image
        source={require('@/assets/images/icon.png')}
        style={styles.avatarImage}
        contentFit="cover"
      />
    </View>
  );
}

/**
 * Compact horizontal أطلب إن wordmark matching the brand identity.
 */
export function BrandWordmark() {
  const { colors, fontFamily } = useTheme();

  return (
    <View style={[styles.wordmarkRow, styles.wordmarkRowRtl]}>
      <ThemedText
        style={[
          styles.wordmarkText,
          styles.wordmarkTextRtl,
          { fontFamily: fontFamily.bold, color: colors.brand.primary },
        ]}>
        {'أطلب'}
      </ThemedText>
      <ThemedText
        style={[
          styles.wordmarkText,
          styles.wordmarkTextRtl,
          { fontFamily: fontFamily.bold, color: colors.brand.secondarySoft },
        ]}>
        {' '}
        {'إن'}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    borderWidth: 4,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wordmarkRowRtl: {
    direction: 'rtl',
  },
  wordmarkText: {
    fontSize: 18,
    lineHeight: 24,
  },
  wordmarkTextRtl: {
    writingDirection: 'rtl',
  },
});
