import React from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ui/themed-text';
import { DISPLAY_STATUS_LABELS } from '@/constants/strings';
import { useTheme } from '@/hooks/use-theme';
import type { CustomerDisplayStatus } from '@/types/api/otlobin';

export type BadgeTone = 'brand' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

interface BadgeProps {
  label: string;
  tone?: BadgeTone;
}

export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  const { colors, radius, spacing } = useTheme();

  const { bg, text, border } = (() => {
    switch (tone) {
      case 'brand':
        return {
          bg: colors.brand.primarySoft,
          text: colors.brand.onPrimarySoft,
          border: colors.brand.inversePrimary,
        };
      case 'secondary':
        return {
          bg: colors.brand.secondarySoft,
          text: colors.brand.onSecondaryContainer,
          border: colors.brand.secondarySoft,
        };
      case 'success':
        return {
          bg: colors.status.successSoft,
          text: colors.status.onSuccessSoft,
          border: colors.status.successSoft,
        };
      case 'warning':
        return {
          bg: colors.status.warningSoft,
          text: colors.status.onWarningSoft,
          border: colors.status.warningSoft,
        };
      case 'danger':
        return {
          bg: colors.status.dangerSoft,
          text: colors.status.onDangerSoft,
          border: colors.status.dangerSoft,
        };
      case 'info':
        return {
          bg: colors.status.infoSoft,
          text: colors.status.info,
          border: colors.status.infoSoft,
        };
      default:
        return {
          bg: colors.surface.sunken,
          text: colors.text.secondary,
          border: colors.border.default,
        };
    }
  })();

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: bg,
          borderColor: border,
          borderRadius: radius.full,
          paddingHorizontal: spacing.sm,
          paddingVertical: spacing.xxs,
        },
      ]}>
      <ThemedText variant="small" style={{ color: text }}>
        {label}
      </ThemedText>
    </View>
  );
}

export function OrderStatusBadge({ status }: { status: CustomerDisplayStatus }) {
  const { colors, radius, spacing } = useTheme();
  const palette = colors.orderStatus[status];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          borderRadius: radius.full,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.xs,
        },
      ]}>
      <ThemedText variant="small" style={{ color: palette.text }}>
        {DISPLAY_STATUS_LABELS[status]}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1,
    borderCurve: 'continuous',
    alignSelf: 'flex-start',
  },
});
