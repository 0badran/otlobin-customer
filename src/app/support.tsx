import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet } from 'react-native';

import { Card } from '@/components/ui/card';
import { ResponsiveContainer } from '@/components/ui/responsive-container';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS } from '@/constants/strings';
import { useAppSettings } from '@/hooks/fetch-hooks/use-catalog';
import { useResponsive } from '@/hooks/use-responsive';
import { useTheme } from '@/hooks/use-theme';
import { getArabicErrorMessage } from '@/utils/api-errors';
import { formatPricePiasters } from '@/utils/formatters';

export default function SupportScreen() {
  const { colors, spacing } = useTheme();
  const { horizontalPadding } = useResponsive();
  const { data, isLoading, error, refetch } = useAppSettings();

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

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen options={{ title: APP_STRINGS.support.title }} />

      <ScrollView contentContainerStyle={{ paddingHorizontal: horizontalPadding, paddingVertical: spacing.lg }}>
        <ResponsiveContainer variant="reading" style={{ gap: spacing.md }}>
        <Card elevated style={{ gap: spacing.xs }}>
          <ThemedText variant="small" color="muted">
            {APP_STRINGS.support.minOrderLabel}
          </ThemedText>
          <ThemedText variant="subtitle">
            {data.minOrderEnabled && data.minOrderAmountPiasters !== null
              ? formatPricePiasters(data.minOrderAmountPiasters)
              : APP_STRINGS.support.noMinOrder}
          </ThemedText>
        </Card>

        <Card elevated style={{ gap: spacing.xs }}>
          <ThemedText variant="small" color="muted">
            {APP_STRINGS.support.deliveryTimeLabel}
          </ThemedText>
          <ThemedText variant="subtitle">
            {`${data.baseDeliveryMinutes} ${APP_STRINGS.common.minutesUnit} (+${data.extraStopDeliveryMinutes} ${APP_STRINGS.common.minutesUnit} ${APP_STRINGS.support.extraStopMinutesLabel})`}
          </ThemedText>
        </Card>

        {data.supportPhone ? (
          <Pressable onPress={() => void Linking.openURL(`tel:${data.supportPhone}`)}>
            <Card elevated style={[styles.row, { gap: spacing.md }]}>
              <Ionicons name="call-outline" size={22} color={colors.brand.secondary} />
              <ThemedText variant="bodyMedium" style={styles.flex}>
                {`${APP_STRINGS.support.callSupport}: ${data.supportPhone}`}
              </ThemedText>
            </Card>
          </Pressable>
        ) : null}

        {data.supportWhatsapp ? (
          <Pressable
            onPress={() =>
              void Linking.openURL(
                `https://wa.me/${data.supportWhatsapp?.replace(/[^0-9]/g, '') ?? ''}`
              )
            }>
            <Card elevated style={[styles.row, { gap: spacing.md }]}>
              <Ionicons name="logo-whatsapp" size={22} color={colors.status.success} />
              <ThemedText variant="bodyMedium" style={styles.flex}>
                {`${APP_STRINGS.support.whatsappSupport}: ${data.supportWhatsapp}`}
              </ThemedText>
            </Card>
          </Pressable>
        ) : null}

        {data.supportEmail ? (
          <Pressable onPress={() => void Linking.openURL(`mailto:${data.supportEmail}`)}>
            <Card elevated style={[styles.row, { gap: spacing.md }]}>
              <Ionicons name="mail-outline" size={22} color={colors.brand.secondary} />
              <ThemedText variant="bodyMedium" style={styles.flex}>
                {`${APP_STRINGS.support.emailSupport}: ${data.supportEmail}`}
              </ThemedText>
            </Card>
          </Pressable>
        ) : null}

        {data.termsUrl ? (
          <Pressable onPress={() => void WebBrowser.openBrowserAsync(data.termsUrl!)}>
            <Card elevated style={[styles.row, { gap: spacing.md }]}>
              <Ionicons name="document-text-outline" size={22} color={colors.text.link} />
              <ThemedText variant="bodyMedium" color="link" style={styles.flex}>
                {APP_STRINGS.support.termsLink}
              </ThemedText>
            </Card>
          </Pressable>
        ) : null}
        </ResponsiveContainer>
      </ScrollView>
    </ThemedView>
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
});
