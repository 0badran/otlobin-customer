import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { TextField } from '@/components/ui/text-field';
import { ThemedText } from '@/components/ui/themed-text';
import { APP_STRINGS } from '@/constants/strings';
import { useTheme } from '@/hooks/use-theme';

interface OrderDetailActionsProps {
  isEndedOrder: boolean;
  canSelfCancel: boolean;
  isReordering: boolean;
  isCancelling: boolean;
  showCancelForm: boolean;
  cancelReason: string;
  onReorder: () => void;
  onReportIssue: () => void;
  onOpenCancelForm: () => void;
  onCloseCancelForm: () => void;
  onCancelReasonChange: (value: string) => void;
  onConfirmCancel: () => void;
}

export function OrderDetailActions({
  isEndedOrder,
  canSelfCancel,
  isReordering,
  isCancelling,
  showCancelForm,
  cancelReason,
  onReorder,
  onReportIssue,
  onOpenCancelForm,
  onCloseCancelForm,
  onCancelReasonChange,
  onConfirmCancel,
}: OrderDetailActionsProps) {
  const { colors, radius, spacing } = useTheme();

  return (
    <View style={{ gap: spacing.sm }}>
      {isEndedOrder ? (
        <View style={[styles.row, { gap: spacing.sm }]}>
          <Button
            title={APP_STRINGS.orders.reorder}
            variant="primary"
            loading={isReordering}
            style={styles.flex}
            onPress={onReorder}
          />
          <Pressable
            onPress={onReportIssue}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.subtleButton,
              styles.flex,
              {
                backgroundColor: pressed
                  ? colors.border.default
                  : colors.surface.sunken,
                borderColor: colors.border.default,
                borderRadius: radius.full,
                paddingHorizontal: spacing.md,
              },
            ]}>
            <ThemedText variant="label" color="primary">
              {APP_STRINGS.orders.reportIssue}
            </ThemedText>
          </Pressable>
        </View>
      ) : (
        <Pressable
          onPress={onReportIssue}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.subtleButton,
            {
              backgroundColor: pressed
                ? colors.border.default
                : colors.surface.sunken,
              borderColor: colors.border.default,
              borderRadius: radius.full,
              paddingHorizontal: spacing.lg,
            },
          ]}>
          <ThemedText variant="label" color="primary">
            {APP_STRINGS.orders.reportIssue}
          </ThemedText>
        </Pressable>
      )}

      {canSelfCancel ? (
        showCancelForm ? (
          <Card padding="md" style={{ gap: spacing.sm }}>
            <TextField
              placeholder={APP_STRINGS.orders.cancelReasonPlaceholder}
              value={cancelReason}
              onChangeText={onCancelReasonChange}
              maxLength={300}
            />
            <View style={[styles.row, { gap: spacing.sm }]}>
              <Button
                title={APP_STRINGS.common.confirm}
                variant="danger"
                size="sm"
                loading={isCancelling}
                style={styles.flex}
                onPress={onConfirmCancel}
              />
              <Button
                title={APP_STRINGS.common.back}
                variant="outline"
                size="sm"
                style={styles.flex}
                onPress={onCloseCancelForm}
              />
            </View>
          </Card>
        ) : (
          <Pressable
            onPress={onOpenCancelForm}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.cancelOutlineButton,
              {
                backgroundColor: pressed
                  ? colors.brand.primarySoft
                  : colors.surface.raised,
                borderColor: colors.brand.primary,
                borderRadius: radius.full,
                paddingHorizontal: spacing.lg,
              },
            ]}>
            <ThemedText
              variant="label"
              style={{ color: colors.brand.primary }}>
              {APP_STRINGS.orders.cancelOrder}
            </ThemedText>
          </Pressable>
        )
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  subtleButton: {
    minHeight: 46,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
  cancelOutlineButton: {
    minHeight: 46,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
});
