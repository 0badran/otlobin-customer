import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ui/themed-text';
import { useTheme } from '@/hooks/use-theme';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

const LOGO_ASPECT_RATIO = 590 / 182;

/**
 * Renders the official brand logo directly from assets/images/logo.svg.
 */
export function BrandLogo({ size = 'md' }: BrandLogoProps) {
  const height = size === 'sm' ? 32 : size === 'lg' ? 56 : 42;
  const width = Math.round(height * LOGO_ASPECT_RATIO);

  return (
    <Image
      source={require('@/assets/images/logo.svg')}
      style={{ width, height }}
      contentFit="contain"
    />
  );
}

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
 * Compact horizontal Otlob in / أطلب إن wordmark matching the brand identity.
 */
export function BrandWordmark({ locale = 'ar' }: { locale?: 'en' | 'ar' }) {
  const { colors, fontFamily } = useTheme();
  const isAr = locale === 'ar';

  return (
    <View style={[styles.wordmarkRow, isAr ? styles.wordmarkRowRtl : styles.wordmarkRowLtr]}>
      <ThemedText
        style={[
          styles.wordmarkText,
          isAr ? styles.wordmarkTextRtl : styles.wordmarkTextLtr,
          { fontFamily: fontFamily.bold, color: colors.brand.primary },
        ]}>
        {isAr ? 'أطلب' : 'Otlob'}
      </ThemedText>
      <ThemedText
        style={[
          styles.wordmarkText,
          isAr ? styles.wordmarkTextRtl : styles.wordmarkTextLtr,
          { fontFamily: fontFamily.bold, color: colors.brand.secondarySoft },
        ]}>
        {' '}
        {isAr ? 'إن' : 'in'}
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
  wordmarkRowLtr: {
    direction: 'ltr',
  },
  wordmarkRowRtl: {
    direction: 'rtl',
  },
  wordmarkText: {
    fontSize: 18,
    lineHeight: 24,
  },
  wordmarkTextLtr: {
    writingDirection: 'ltr',
  },
  wordmarkTextRtl: {
    writingDirection: 'rtl',
  },
});
