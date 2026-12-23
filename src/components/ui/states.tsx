import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/ui/themed-text';
import { APP_STRINGS } from '@/constants/strings';
import { useTheme } from '@/hooks/use-theme';

export function LoadingState({ message = APP_STRINGS.common.loading }: { message?: string }) {
  const { colors, spacing } = useTheme();
  return (
    <View style={[styles.center, { padding: spacing.xl, gap: spacing.md }]}>
      <ActivityIndicator size="large" color={colors.brand.secondary} />
      <ThemedText variant="caption" color="muted">
        {message}
      </ThemedText>
    </View>
  );
}

interface EmptyStateProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon = 'cube-outline',
  title,
  subtitle,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const { colors, radius, spacing } = useTheme();
  return (
    <View style={[styles.center, { padding: spacing.xl, gap: spacing.md }]}>
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: colors.brand.primarySoft,
            borderRadius: radius.full,
          },
        ]}>
        <Ionicons name={icon} size={32} color={colors.brand.onPrimarySoft} />
      </View>
      <ThemedText variant="subtitle" style={styles.centerText}>
        {title}
      </ThemedText>
      {subtitle ? (
        <ThemedText variant="caption" color="muted" style={styles.centerText}>
          {subtitle}
        </ThemedText>
      ) : null}
      {actionLabel && onAction ? (
        <Button title={actionLabel} onPress={onAction} size="md" />
      ) : null}
    </View>
  );
}

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  const { colors, radius, spacing } = useTheme();
  return (
    <View style={[styles.center, { padding: spacing.xl, gap: spacing.md }]}>
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: colors.status.dangerSoft,
            borderRadius: radius.full,
          },
        ]}>
        <Ionicons name="alert-circle-outline" size={32} color={colors.status.danger} />
      </View>
      <ThemedText variant="bodyMedium" color="danger" style={styles.centerText}>
        {message}
      </ThemedText>
      {onRetry ? (
        <Button
          title={APP_STRINGS.common.retry}
          variant="outline"
          size="sm"
          onPress={onRetry}
        />
      ) : null}
    </View>
  );
}

export function SkeletonBlock({
  height = 20,
  width = '100%',
  borderRadius,
}: {
  height?: number;
  width?: number | `${number}%`;
  borderRadius?: number;
}) {
  const { colors, radius } = useTheme();
  return (
    <View
      style={{
        height,
        width,
        backgroundColor: colors.surface.sunken,
        borderRadius: borderRadius ?? radius.sm,
        borderCurve: 'continuous',
      }}
    />
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    textAlign: 'center',
  },
});
