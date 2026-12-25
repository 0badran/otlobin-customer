import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ResponsiveContainer } from '@/components/ui/responsive-container';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { TextField } from '@/components/ui/text-field';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS } from '@/constants/strings';
import { useOrderDetail, useRateOrder } from '@/hooks/fetch-hooks/use-orders';
import { useResponsive } from '@/hooks/use-responsive';
import { useTheme } from '@/hooks/use-theme';
import { showToast } from '@/stores/feedback-store';
import { getArabicErrorMessage } from '@/utils/api-errors';

function StarSelector({
  value,
  onChange,
}: {
  value: number;
  onChange: (rating: number) => void;
}) {
  const { colors, spacing } = useTheme();
  return (
    <View style={[styles.starsRow, { gap: spacing.sm }]}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Pressable key={star} onPress={() => onChange(star)} hitSlop={6}>
          <Ionicons
            name={star <= value ? 'star' : 'star-outline'}
            size={28}
            color={star <= value ? colors.status.warning : colors.text.muted}
          />
        </Pressable>
      ))}
    </View>
  );
}

export default function RateOrderScreen() {
  const { id, initialRating } = useLocalSearchParams<{
    id: string;
    initialRating?: string;
  }>();
  const orderId = Number(id);
  const { back } = useRouter();
  const { spacing } = useTheme();
  const { horizontalPadding } = useResponsive();

  const parsedInitialRating = (() => {
    const num = Number(initialRating);
    if (Number.isInteger(num) && num >= 1 && num <= 5) {
      return num;
    }
    return 5;
  })();

  const { data, isLoading, error, refetch } = useOrderDetail(orderId);
  const { mutateAsync: rateOrder, isPending, error: rateError } = useRateOrder(orderId);

  const [driverRating, setDriverRating] = useState(parsedInitialRating);
  const [driverComment, setDriverComment] = useState('');
  const [storeRatings, setStoreRatings] = useState<Record<number, number>>({});

  if (isLoading) {
    return (
      <ThemedView style={styles.flex}>
        <LoadingState />
      </ThemedView>
    );
  }

  if (error || !data) {
    return (
      <ThemedView style={styles.flex}>
        <ErrorState message={getArabicErrorMessage(error)} onRetry={refetch} />
      </ThemedView>
    );
  }

  const handleSubmit = async () => {
    try {
      const payload = {
        driverRating,
        driverComment: driverComment.trim() || undefined,
        storeRatings: data.stops.map((stop) => ({
          orderStopId: stop.id,
          rating: storeRatings[stop.id] ?? parsedInitialRating,
        })),
      };
      const res = await rateOrder(payload);
      showToast({
        message: res.updated ? 'تم تحديث تقييمك بنجاح' : 'شكرًا لك! تم إرسال تقييمك بنجاح',
        tone: 'success',
      });
      back();
    } catch {
      // Displayed below
    }
  };

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen options={{ title: APP_STRINGS.orders.rateTitle }} />

      <ScrollView contentContainerStyle={{ paddingHorizontal: horizontalPadding, paddingVertical: spacing.lg }}>
        <ResponsiveContainer variant="form" style={{ gap: spacing.lg }}>
        <Card elevated style={{ gap: spacing.md }}>
          <ThemedText variant="subtitle">{APP_STRINGS.orders.driverRatingLabel}</ThemedText>
          <StarSelector value={driverRating} onChange={setDriverRating} />
          <TextField
            label={APP_STRINGS.orders.driverCommentLabel}
            value={driverComment}
            onChangeText={setDriverComment}
            multiline
          />
        </Card>

        <Card elevated style={{ gap: spacing.md }}>
          <ThemedText variant="subtitle">{APP_STRINGS.orders.storeRatingsTitle}</ThemedText>
          {data.stops.map((stop) => (
            <View key={stop.id} style={{ gap: spacing.xs }}>
              <ThemedText variant="bodyMedium">{stop.storeName}</ThemedText>
              <StarSelector
                value={storeRatings[stop.id] ?? parsedInitialRating}
                onChange={(r) => setStoreRatings((prev) => ({ ...prev, [stop.id]: r }))}
              />
            </View>
          ))}
        </Card>

        {rateError ? (
          <ThemedText variant="caption" color="danger">
            {getArabicErrorMessage(rateError)}
          </ThemedText>
        ) : null}

        <Button
          title={APP_STRINGS.orders.submitRating}
          loading={isPending}
          fullWidth
          size="lg"
          onPress={handleSubmit}
        />
        </ResponsiveContainer>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
