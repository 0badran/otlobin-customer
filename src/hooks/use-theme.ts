import { useMemo } from 'react';
import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

import { type AppTheme, theme } from '@/theme/tokens';

type NamedStyle = ViewStyle | TextStyle | ImageStyle;

/**
 * Returns the active Otlob In design tokens (Light Mode Only).
 */
export function useTheme(): AppTheme {
  return theme;
}

/**
 * Creates memoized StyleSheet styles bound to the design tokens.
 */
export function useThemedStyles<T extends Record<string, NamedStyle>>(
  factory: (t: AppTheme) => T
): T {
  const currentTheme = useTheme();
  return useMemo(() => StyleSheet.create(factory(currentTheme)), [currentTheme, factory]);
}
