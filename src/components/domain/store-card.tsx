import Ionicons from '@expo/vector-icons/Ionicons';
import React, { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { MediaThumb } from '@/components/ui/media-thumb';
import { ThemedText } from '@/components/ui/themed-text';
import { APP_STRINGS } from '@/constants/strings';
import { useTheme } from '@/hooks/use-theme';
import type { StoreListItem } from '@/types/api/otlobin';
import { formatDistanceMeters, formatRating } from '@/utils/formatters';

interface StoreCardProps {
  store: StoreListItem;
  onPress: (storeId: number) => void;
}

export const StoreCard = memo(function StoreCard({ store, onPress }: StoreCardProps) {
  const { colors, spacing } = useTheme();
  const distanceLabel = formatDistanceMeters(store.distanceMeters);
  const isClosed = !store.isOpen;

  return (
    <Pressable onPress={() => onPress(store.id)}>
      <Card elevated padding="md" style={isClosed ? styles.closedCard : undefined}>
        <View style={[styles.row, { gap: spacing.md }]}>
          <MediaThumb
            url={store.logoUrl}
            size={72}
            bordered
            fallbackIcon="storefront-outline"
            fallbackIconSize={26}
            fallbackIconColor={isClosed ? colors.text.muted : colors.brand.secondary}
            style={isClosed ? styles.closedLogo : undefined}
          />

          <View style={[styles.info, { gap: spacing.xs }]}>
            <ThemedText
              variant="subtitle"
              color={isClosed ? 'secondary' : 'primary'}
              numberOfLines={1}>
              {store.name}
            </ThemedText>

            <ThemedText variant="caption" color="muted" numberOfLines={1}>
              {`${store.categoryNameAr} • ${store.addressText}`}
            </ThemedText>

            <View style={[styles.metaRow, { gap: spacing.sm }]}>
              <View style={[styles.ratingRow, { gap: spacing.xxs }]}>
                <Ionicons
                  name="star"
                  size={14}
                  color={isClosed ? colors.text.muted : colors.status.success}
                />
                <ThemedText variant="small" color={isClosed ? 'muted' : 'secondary'}>
                  {formatRating(store.ratingAvg)}
                </ThemedText>
              </View>

              {distanceLabel ? (
                <ThemedText variant="small" color="muted">
                  {distanceLabel}
                </ThemedText>
              ) : null}
            </View>
          </View>

          <View style={styles.badgeWrap}>
            <Badge
              label={store.isOpen ? APP_STRINGS.home.openShort : APP_STRINGS.home.closedCurrently}
              tone={store.isOpen ? 'success' : 'neutral'}
            />
          </View>
        </View>
      </Card>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  closedCard: {
    opacity: 0.78,
  },
  closedLogo: {
    opacity: 0.55,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: {
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badgeWrap: {
    alignSelf: 'flex-start',
  },
});
