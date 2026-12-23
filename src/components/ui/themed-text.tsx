import { StyleSheet, Text, type TextProps } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import type { TypographyVariant } from '@/theme/tokens';

export type TextColorRole =
  | 'primary'
  | 'secondary'
  | 'muted'
  | 'disabled'
  | 'inverse'
  | 'link'
  | 'onPrimary'
  | 'onPrimarySoft'
  | 'onSecondary'
  | 'onSecondaryContainer'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

export interface ThemedTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: TextColorRole;
}

export function ThemedText({
  variant = 'body',
  color = 'primary',
  style,
  ...rest
}: ThemedTextProps) {
  const { colors, typography } = useTheme();

  const resolvedColor = (() => {
    switch (color) {
      case 'onPrimary':
        return colors.brand.onPrimary;
      case 'onPrimarySoft':
        return colors.brand.onPrimarySoft;
      case 'onSecondary':
        return colors.brand.onSecondary;
      case 'onSecondaryContainer':
        return colors.brand.onSecondaryContainer;
      case 'success':
        return colors.status.success;
      case 'warning':
        return colors.status.warning;
      case 'danger':
        return colors.status.danger;
      case 'info':
        return colors.status.info;
      default:
        return colors.text[color];
    }
  })();

  return (
    <Text
      style={[styles.rtlText, typography[variant], { color: resolvedColor }, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  rtlText: {
    writingDirection: 'rtl',
    textAlign: 'left',
  },
});
