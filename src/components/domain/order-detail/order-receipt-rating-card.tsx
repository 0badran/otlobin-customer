import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';

import { Card } from '@/components/ui/card';
import { ThemedText } from '@/components/ui/themed-text';
import { APP_STRINGS } from '@/constants/strings';
import { useTheme } from '@/hooks/use-theme';
import { formatDateTimeArabic } from '@/utils/formatters';

interface OrderReceiptRatingCardProps {
  customerConfirmedAt: string | null;
  isConfirming: boolean;
  onConfirmReceipt: () => void;
  onSelectRating: (rating: number) => void;
}

const STARS = [1, 2, 3, 4, 5] as const;

export function OrderReceiptRatingCard({
  customerConfirmedAt,
  isConfirming,
  onConfirmReceipt,
  onSelectRating,
}: OrderReceiptRatingCardProps) {
  const { colors, radius, spacing } = useTheme();

  return (
    <Card padding="md" style={{ gap: spacing.md }}>
      {customerConfirmedAt ? (
        <View
          style={[
            styles.confirmedBox,
            {
              backgroundColor: colors.status.successSoft,
              borderRadius: radius.full,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              gap: spacing.xs,
            },
          ]}>
          <Ionicons
            name="checkmark-circle"
            size={18}
            color={colors.status.success}
          />
          <ThemedText variant="small" color="success">
            {`${APP_STRINGS.orders.receiptConfirmed} ${formatDateTimeArabic(
              customerConfirmedAt
            )}`}
          </ThemedText>
        </View>
      ) : (
        <Pressable
          disabled={isConfirming}
          onPress={onConfirmReceipt}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.confirmButton,
            {
              backgroundColor: colors.status.success,
              borderRadius: radius.full,
              opacity: isConfirming ? 0.65 : pressed ? 0.88 : 1,
              paddingVertical: spacing.md,
              paddingHorizontal: spacing.lg,
            },
          ]}>
          {isConfirming ? (
            <ActivityIndicator size="small" color={colors.status.onSuccess} />
          ) : (
            <ThemedText
              variant="label"
              style={{ color: colors.status.onSuccess }}>
              {APP_STRINGS.orders.confirmReceipt}
            </ThemedText>
          )}
        </Pressable>
      )}

      <View
        style={{
          borderTopWidth: 1,
          borderTopColor: colors.border.subtle,
          paddingTop: spacing.md,
          gap: spacing.sm,
        }}>
        <ThemedText variant="subtitle">
          {APP_STRINGS.orders.rateExperienceTitle}
        </ThemedText>

        <View style={[styles.starsRow, { gap: spacing.md }]}>
          {STARS.map((star) => (
            <Pressable
              key={star}
              onPress={() => onSelectRating(star)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`${star}`}>
              <Ionicons
                name="star-outline"
                size={28}
                color={colors.border.strong}
              />
            </Pressable>
          ))}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  confirmButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
  confirmedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
});
