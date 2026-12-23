import { FlashList } from '@shopify/flash-list';
import { Stack } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS } from '@/constants/strings';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsInfinite,
} from '@/hooks/fetch-hooks/use-notifications';
import { useTheme } from '@/hooks/use-theme';
import { getArabicErrorMessage } from '@/utils/api-errors';
import { formatDateTimeArabic } from '@/utils/formatters';

export default function NotificationsScreen() {
  const { colors, spacing } = useTheme();
  const {
    data,
    isLoading,
    error,
    refetch,
    isRefetching,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useNotificationsInfinite();

  const { mutate: markRead } = useMarkNotificationRead();
  const { mutate: markAllRead, isPending: isMarkingAll } = useMarkAllNotificationsRead();

  const notifications = useMemo(() => data?.pages.flatMap((p) => p.notifications) ?? [], [data]);
  const unreadCount = data?.pages[0]?.unreadCount ?? 0;

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen
        options={{
          title: APP_STRINGS.notifications.title,
          headerRight: () =>
            unreadCount > 0 ? (
              <Button
                title={APP_STRINGS.notifications.markAllRead}
                variant="ghost"
                size="sm"
                loading={isMarkingAll}
                onPress={() => markAllRead()}
              />
            ) : null,
        }}
      />

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={getArabicErrorMessage(error)} onRetry={refetch} />
      ) : (
        <FlashList
          data={notifications}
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
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) {
              void fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
          renderItem={({ item }) => {
            const unread = item.readAt === null;
            return (
              <Pressable
                onPress={() => {
                  if (unread) markRead(item.id);
                }}>
                <Card
                  elevated
                  subtle={unread}
                  style={{
                    borderColor: unread ? colors.border.focus : colors.border.default,
                    gap: spacing.xs,
                  }}>
                  <ThemedText variant={unread ? 'bodyMedium' : 'body'}>{item.body}</ThemedText>
                  <ThemedText variant="small" color="muted">
                    {formatDateTimeArabic(item.createdAt)}
                  </ThemedText>
                </Card>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="notifications-off-outline"
              title={APP_STRINGS.notifications.emptyTitle}
              subtitle={APP_STRINGS.notifications.emptySubtitle}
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
});
