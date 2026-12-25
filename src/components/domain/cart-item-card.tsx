import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { MediaThumb } from '@/components/ui/media-thumb';
import { PriceTag } from '@/components/ui/price-tag';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { ThemedText } from '@/components/ui/themed-text';
import { APP_STRINGS } from '@/constants/strings';
import { useTheme } from '@/hooks/use-theme';
import { getVariantDisplayLabel, joinMetaParts } from '@/utils/variant-label';

export interface CartItemCardProps {
  productName: string;
  variantLabel: string;
  variantCount?: number;
  storeName: string;
  isStoreOpen: boolean;
  imageUrl: string | null;
  quantity: number;
  unitPricePiasters: number;
  finalUnitPricePiasters: number;
  totalPricePiasters: number;
  notes?: string | null;
  isAvailable?: boolean;
  unavailableMessage?: string | null;
  disabled?: boolean;
  onPressProduct: () => void;
  onDecrementOrRemove: () => void;
  onIncrement: () => void;
}

/**
 * Independent cart product card matching the Otlob In Cart redesign.
 * Shared between guest and authenticated carts.
 */
export function CartItemCard({
  productName,
  variantLabel,
  variantCount,
  storeName,
  isStoreOpen,
  imageUrl,
  quantity,
  unitPricePiasters,
  finalUnitPricePiasters,
  totalPricePiasters,
  notes,
  isAvailable = true,
  unavailableMessage,
  disabled = false,
  onPressProduct,
  onDecrementOrRemove,
  onIncrement,
}: CartItemCardProps) {
  const { spacing } = useTheme();
  const hasDiscount = unitPricePiasters > finalUnitPricePiasters;
  const metaText = joinMetaParts(
    getVariantDisplayLabel(variantLabel, productName, variantCount),
    storeName
  );

  return (
    <Card
      elevated
      padding="md"
      style={[
        styles.card,
        {
          gap: spacing.md,
          opacity: isAvailable ? 1 : 0.72,
        },
      ]}>
      <Pressable onPress={onPressProduct}>
        <MediaThumb url={imageUrl} size={76} />
      </Pressable>

      <View style={[styles.detailsCol, { gap: spacing.xs }]}>
        <Pressable onPress={onPressProduct} style={{ gap: spacing.xxs }}>
          <ThemedText variant="subtitle" numberOfLines={1}>
            {productName}
          </ThemedText>

          <ThemedText variant="small" color="muted" numberOfLines={1}>
            {metaText}
          </ThemedText>

          {!isStoreOpen ? (
            <View style={{ marginTop: spacing.xxs }}>
              <Badge label={APP_STRINGS.home.closedCurrently} tone="neutral" />
            </View>
          ) : null}

          {!isAvailable && unavailableMessage ? (
            <ThemedText variant="small" color="danger">
              {unavailableMessage}
            </ThemedText>
          ) : null}

          {notes ? (
            <ThemedText variant="small" color="secondary" numberOfLines={2}>
              {notes}
            </ThemedText>
          ) : null}
        </Pressable>

        <View style={[styles.bottomRow, { gap: spacing.sm }]}>
          <PriceTag
            pricePiasters={totalPricePiasters}
            originalPricePiasters={hasDiscount ? unitPricePiasters * quantity : null}
            variant="subtitle"
          />

          <QuantityStepper
            quantity={quantity}
            disabled={disabled}
            onDecrement={onDecrementOrRemove}
            onIncrement={onIncrement}
          />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  detailsCol: {
    flex: 1,
    minHeight: 76,
    justifyContent: 'space-between',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
