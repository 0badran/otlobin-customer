import Ionicons from '@expo/vector-icons/Ionicons';
import React, { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { MediaThumb } from '@/components/ui/media-thumb';
import { PriceTag } from '@/components/ui/price-tag';
import { ThemedText } from '@/components/ui/themed-text';
import { useTheme } from '@/hooks/use-theme';
import type { FeaturedProductItem } from '@/types/api/otlobin';

interface FeaturedProductCardProps {
  item: FeaturedProductItem;
  onPressProduct: (productId: number) => void;
  onPressStore: (storeId: number) => void;
}

/**
 * 2-column grid card for `featuredProducts` from `GET /api/v1/customer/home`.
 */
export const FeaturedProductCard = memo(function FeaturedProductCard({
  item,
  onPressProduct,
  onPressStore,
}: FeaturedProductCardProps) {
  const { colors, radius, spacing } = useTheme();
  const hasDiscount =
    item.discountType !== 'none' && item.pricePiasters > item.startingPricePiasters;

  return (
    <Pressable style={styles.flex} onPress={() => onPressProduct(item.productId)}>
      <Card elevated padding="md" style={[styles.card, { gap: spacing.sm }]}>
        <MediaThumb url={item.imageUrl} aspectRatio={1.25} fallbackIconSize={28}>
          {item.featuredLabel ? (
            <View style={[styles.labelOverlay, { top: spacing.xs, start: spacing.xs }]}>
              <Badge label={item.featuredLabel} tone="secondary" />
            </View>
          ) : null}
        </MediaThumb>

        <View style={{ gap: spacing.xxs }}>
          <ThemedText variant="label" numberOfLines={1}>
            {item.name}
          </ThemedText>
          <ThemedText variant="small" color="muted" numberOfLines={1}>
            {`${item.variantLabel} • ${item.storeName}`}
          </ThemedText>
        </View>

        <View style={styles.footerRow}>
          <View style={styles.priceGroup}>
            <PriceTag
              pricePiasters={item.startingPricePiasters}
              originalPricePiasters={hasDiscount ? item.pricePiasters : null}
              layout="column"
            />
          </View>

          <Pressable
            hitSlop={6}
            onPress={(e) => {
              e.stopPropagation();
              onPressStore(item.storeId);
            }}
            style={[
              styles.storeBtn,
              {
                backgroundColor: colors.brand.primarySoft,
                borderRadius: radius.md,
              },
            ]}>
            <Ionicons name="storefront-outline" size={18} color={colors.brand.primary} />
          </Pressable>
        </View>
      </Card>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  card: {
    flex: 1,
    justifyContent: 'space-between',
  },
  labelOverlay: {
    position: 'absolute',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceGroup: {
    flex: 1,
    alignItems: 'flex-start',
  },
  storeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
});
