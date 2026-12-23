import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/ui/themed-text';
import { useTheme } from '@/hooks/use-theme';

export type NoticeTone = 'danger' | 'warning' | 'info' | 'success' | 'neutral';

export interface NoticeBannerProps {
  tone?: NoticeTone;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  centered?: boolean;
}

export function NoticeBanner({
  tone = 'warning',
  message,
  actionLabel,
  onAction,
  centered = false,
}: NoticeBannerProps) {
  const { colors, radius, spacing } = useTheme();

  const palette = (() => {
    switch (tone) {
      case 'danger':
        return {
          bg: colors.status.dangerSoft,
          border: colors.status.danger,
          text: 'danger' as const,
        };
      case 'info':
        return {
          bg: colors.status.infoSoft,
          border: colors.status.info,
          text: 'info' as const,
        };
      case 'success':
        return {
          bg: colors.status.successSoft,
          border: colors.status.success,
          text: 'success' as const,
        };
      case 'neutral':
        return {
          bg: colors.surface.default,
          border: colors.border.default,
          text: 'muted' as const,
        };
      default:
        return {
          bg: colors.status.warningSoft,
          border: colors.status.warning,
          text: 'warning' as const,
        };
    }
  })();

  return (
    <View
      style={[
        styles.banner,
        centered ? styles.centered : styles.start,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          borderRadius: radius.md,
          padding: spacing.md,
          gap: spacing.sm,
        },
      ]}>
      <ThemedText
        variant="caption"
        color={palette.text}
        style={centered ? styles.centerText : undefined}>
        {message}
      </ThemedText>
      {actionLabel && onAction ? (
        <Button title={actionLabel} variant="outline" size="sm" onPress={onAction} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderWidth: 1,
    borderCurve: 'continuous',
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  start: {
    alignItems: 'flex-start',
  },
  centerText: {
    textAlign: 'center',
  },
});
