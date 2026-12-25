import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { useResponsive } from '@/hooks/use-responsive';
import { useTheme } from '@/hooks/use-theme';

export type ResponsiveContainerVariant = 'wide' | 'reading' | 'form' | 'auth';

export interface ResponsiveContainerProps extends ViewProps {
  variant?: ResponsiveContainerVariant;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Centers page content inside a comfortable max-width on tablets while keeping
 * full-bleed `width: '100%'` on phones (`< 600dp`).
 */
export function ResponsiveContainer({
  variant = 'wide',
  padded = false,
  style,
  children,
  ...rest
}: ResponsiveContainerProps) {
  const { layout } = useTheme();
  const { horizontalPadding } = useResponsive();

  const maxWidth =
    variant === 'auth'
      ? layout.maxAuthWidth
      : variant === 'form'
        ? layout.maxFormWidth
        : variant === 'reading'
          ? layout.maxReadingWidth
          : layout.maxContentWidth;

  return (
    <View
      style={[
        styles.container,
        { maxWidth },
        padded ? { paddingHorizontal: horizontalPadding } : null,
        style,
      ]}
      {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignSelf: 'center',
  },
});
