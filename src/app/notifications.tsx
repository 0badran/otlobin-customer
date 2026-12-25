import Ionicons from '@expo/vector-icons/Ionicons';
import { FlashList } from '@shopify/flash-list';
import { Stack } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { FilterChip } from '@/components/ui/filter-chip';
import { ResponsiveContainer } from '@/components/ui/responsive-container';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS } from '@/constants/strings';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsInfinite,
} from '@/hooks/fetch-hooks/use-notifications';
import { useResponsive } from '@/hooks/use-responsive';
import { useTheme } from '@/hooks/use-theme';
import type { ThemeColors } from '@/theme/tokens';
import { getArabicErrorMessage } from '@/utils/api-errors';
import { formatRelativeTimeArabic } from '@/utils/formatters';

interface NotificationVisuals {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  bgColor: string;
  title: string;
}

function getNotificationVisuals(type: string, colors: ThemeColors): NotificationVisuals {
  const normalized = type.toLowerCase();
  const { typeTitles } = APP_STRINGS.notifications;

  if (normalized.includes('out_for_delivery') || normalized.includes('driver')) {
    return {
      icon: 'bicycle-outline',
      iconColor: colors.brand.primary,
      bgColor: colors.brand.primarySoft,
      title: typeTitles.outForDelivery,
    };
  }

  if (normalized.includes('substitut') || normalized.includes('item')) {
    return {
      icon: 'swap-horizontal-outline',
      iconColor: colors.status.warning,
      bgColor: colors.status.warningSoft,
      title: typeTitles.substitution,
    };
  }

  if (normalized.includes('deliver') || normalized.includes('confirm')) {
    return {
      icon: 'checkmark-done-outline',
      iconColor: colors.status.success,
      bgColor: colors.status.successSoft,
      title: typeTitles.delivered,
    };
  }

  if (normalized.includes('promo') || normalized.includes('free') || normalized.includes('offer')) {
    return {
      icon: 'car-outline',
      iconColor: colors.status.success,
      bgColor: colors.status.successSoft,
      title: typeTitles.promo,
    };
  }

  if (normalized.includes('issue') || normalized.includes('support') || normalized.includes('reply')) {
    return {
      icon: 'headset-outline',
      iconColor: colors.text.secondary,
      bgColor: colors.surface.sunken,
      title: typeTitles.issueReply,
    };
  }

  if (normalized.includes('cancel')) {
    return {
      icon: 'close-circle-outline',
      iconColor: colors.status.danger,
      bgColor: colors.status.dangerSoft,
      title: typeTitles.cancelled,
    };
  }

  if (normalized.includes('prepar') || normalized.includes('accept')) {
    return {
      icon: 'cube-outline',
      iconColor: colors.brand.primary,
      bgColor: colors.brand.primarySoft,
      title: typeTitles.preparing,
    };
  }

  return {
    icon: 'notifications-outline',
    iconColor: colors.status.info,
    bgColor: colors.status.infoSoft,
    title: typeTitles.default,
  };
}

export default function NotificationsScreen() {
  const { colors, layout, radius, spacing } = useTheme();
  const { width, horizontalPadding } = useResponsive();
  const sideMargin = Math.max(0, (width - layout.maxReadingWidth) / 2);
  const effectivePaddingX = sideMargin + horizontalPadding;
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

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

  const visibleNotifications = useMemo(
    () => (filter === 'unread' ? notifications.filter((n) => n.readAt === null) : notifications),
    [filter, notifications]
  );

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen
        options={{
          title: APP_STRINGS.notifications.title,
          headerRight: () =>
            unreadCount > 0 ? (
              <Pressable
                disabled={isMarkingAll}
                onPress={() => markAllRead()}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.markAllPill,
                  {
                    backgroundColor: colors.brand.primarySoft,
                    borderRadius: radius.full,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.xs,
                    opacity: pressed || isMarkingAll ? 0.7 : 1,
                  },
                ]}>
                {isMarkingAll ? (
                  <ActivityIndicator size="small" color={colors.brand.primary} />
                ) : (
                  <ThemedText variant="small" style={{ color: colors.brand.primary }}>
                    {APP_STRINGS.notifications.markAllRead}
                  </ThemedText>
                )}
              </Pressable>
            ) : null,
        }}
      />

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={getArabicErrorMessage(error)} onRetry={refetch} />
      ) : (
        <View style={styles.flex}>
          <ResponsiveContainer variant="reading">
          <View
            style={[
              styles.filterRow,
              {
                paddingHorizontal: horizontalPadding,
                paddingTop: spacing.md,
                paddingBottom: spacing.sm,
                gap: spacing.sm,
              },
            ]}>
            <FilterChip
              label={APP_STRINGS.notifications.filterAll}
              active={filter === 'all'}
              onPress={() => setFilter('all')}
              size="md"
            />
            <FilterChip
              label={`${APP_STRINGS.notifications.filterUnread} (${unreadCount})`}
              active={filter === 'unread'}
              onPress={() => setFilter('unread')}
              size="md"
            />
          </View>
          </ResponsiveContainer>

          <FlashList
            data={visibleNotifications}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={{
              paddingHorizontal: effectivePaddingX,
              paddingTop: spacing.xs,
              paddingBottom: spacing.xxl,
            }}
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
              const visual = getNotificationVisuals(item.type, colors);

              return (
                <Pressable
                  onPress={() => {
                    if (unread) markRead(item.id);
                  }}>
                  <Card
                    elevated
                    style={{
                      borderColor: unread ? colors.brand.inversePrimary : colors.border.subtle,
                      padding: spacing.md,
                    }}>
                    <View style={[styles.cardRow, { gap: spacing.md }]}>
                      <View
                        style={[
                          styles.iconCircle,
                          {
                            backgroundColor: visual.bgColor,
                            borderRadius: radius.full,
                          },
                        ]}>
                        <Ionicons name={visual.icon} size={22} color={visual.iconColor} />
                      </View>

                      <View style={[styles.flex, { gap: spacing.xxs }]}>
                        <ThemedText variant="subtitle">{visual.title}</ThemedText>
                        <ThemedText variant="caption" color="secondary">
                          {item.body}
                        </ThemedText>
                        <ThemedText variant="small" color="muted">
                          {formatRelativeTimeArabic(item.createdAt)}
                        </ThemedText>
                      </View>

                      {unread ? (
                        <View
                          style={[
                            styles.unreadDot,
                            {
                              backgroundColor: colors.brand.primary,
                              borderRadius: radius.full,
                              marginTop: spacing.xs,
                            },
                          ]}
                        />
                      ) : null}
                    </View>
                  </Card>
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <EmptyState
                icon="notifications-off-outline"
                title={
                  filter === 'unread'
                    ? APP_STRINGS.notifications.emptyUnreadTitle
                    : APP_STRINGS.notifications.emptyTitle
                }
                subtitle={
                  filter === 'unread'
                    ? APP_STRINGS.notifications.emptyUnreadSubtitle
                    : APP_STRINGS.notifications.emptySubtitle
                }
              />
            }
          />
        </View>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  markAllPill: {
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 32,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconCircle: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDot: {
    width: 8,
    height: 8,
  },
});
