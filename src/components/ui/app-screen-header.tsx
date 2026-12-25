import type { Stack } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HeaderBackButton } from '@/components/ui/header-back-button';
import { ThemedText } from '@/components/ui/themed-text';
import { useResponsive } from '@/hooks/use-responsive';
import { useTheme } from '@/hooks/use-theme';

type AppScreenHeaderProps = Parameters<
  NonNullable<
    Exclude<
      NonNullable<React.ComponentProps<typeof Stack>['screenOptions']>,
      (...args: any[]) => unknown
    >['header']
  >
>[0];

export function AppScreenHeader({ options, route, back }: AppScreenHeaderProps) {
  const { colors, layout, spacing } = useTheme();
  const { horizontalPadding } = useResponsive();
  const insets = useSafeAreaInsets();
  const canGoBack = Boolean(back);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface.raised,
          borderBottomColor: colors.border.subtle,
          paddingTop: Math.max(insets.top, spacing.sm),
          paddingHorizontal: horizontalPadding,
          paddingBottom: spacing.md,
        },
      ]}>
      <View
        style={[
          styles.row,
          { maxWidth: layout.maxContentWidth, gap: spacing.md },
        ]}>
        <View style={[styles.startGroup, { gap: spacing.md }]}>
          {options.headerLeft
            ? options.headerLeft({ canGoBack, tintColor: colors.text.primary })
            : <HeaderBackButton />}
          <ThemedText variant="h2" numberOfLines={1} style={styles.title}>
            {options.title ?? route.name}
          </ThemedText>
        </View>

        {options.headerRight ? (
          <View style={styles.rightSlot}>
            {options.headerRight({ canGoBack, tintColor: colors.text.primary })}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderBottomWidth: 1,
  },
  row: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  startGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    flexShrink: 1,
  },
  rightSlot: {
    flexShrink: 0,
  },
});
