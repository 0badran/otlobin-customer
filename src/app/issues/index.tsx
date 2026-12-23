import { FlashList } from '@shopify/flash-list';
import { Stack, useRouter } from 'expo-router';
import React from 'react';
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS, ISSUE_STATUS_LABELS, ISSUE_TYPE_LABELS } from '@/constants/strings';
import { useCustomerIssues } from '@/hooks/fetch-hooks/use-customer';
import { useTheme } from '@/hooks/use-theme';
import { getArabicErrorMessage } from '@/utils/api-errors';
import { formatDateTimeArabic } from '@/utils/formatters';

export default function IssuesScreen() {
  const { push } = useRouter();
  const { colors, spacing } = useTheme();
  const { data, isLoading, error, refetch, isRefetching } = useCustomerIssues();

  const issues = data?.issues ?? [];

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen options={{ title: APP_STRINGS.issues.title }} />
      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={getArabicErrorMessage(error)} onRetry={refetch} />
      ) : (
        <FlashList
          data={issues}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: spacing.lg }}
          ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => void refetch()}
              tintColor={colors.brand.secondary}
            />
          }
          renderItem={({ item }) => (
            <Pressable onPress={() => push(`/orders/${item.orderId}`)}>
              <Card elevated style={{ gap: spacing.xs }}>
                <View style={styles.rowBetween}>
                  <ThemedText variant="subtitle">{ISSUE_TYPE_LABELS[item.issueType]}</ThemedText>
                  <Badge
                    label={ISSUE_STATUS_LABELS[item.status]}
                    tone={
                      item.status === 'resolved'
                        ? 'success'
                        : item.status === 'rejected'
                          ? 'danger'
                          : 'info'
                    }
                  />
                </View>
                {item.orderNumber ? (
                  <ThemedText variant="small" color="muted">
                    {`${APP_STRINGS.orders.orderNumberPrefix} ${item.orderNumber}`}
                  </ThemedText>
                ) : null}
                <ThemedText variant="body" color="secondary">
                  {item.description}
                </ThemedText>
                {item.adminReply ? (
                  <Card subtle padding="sm">
                    <ThemedText variant="caption" color="primary">
                      {`${APP_STRINGS.issues.adminReply} ${item.adminReply}`}
                    </ThemedText>
                  </Card>
                ) : null}
                <ThemedText variant="small" color="muted">
                  {formatDateTimeArabic(item.createdAt)}
                </ThemedText>
              </Card>
            </Pressable>
          )}
          ListEmptyComponent={
            <EmptyState
              icon="chatbox-outline"
              title={APP_STRINGS.issues.emptyTitle}
              subtitle={APP_STRINGS.issues.emptySubtitle}
            />
          }
        />
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
