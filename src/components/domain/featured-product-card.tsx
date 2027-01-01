import Ionicons from "@expo/vector-icons/Ionicons";
import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { MediaThumb } from "@/components/ui/media-thumb";
import { PriceTag } from "@/components/ui/price-tag";
import { ThemedText } from "@/components/ui/themed-text";
import { APP_STRINGS } from "@/constants/strings";
import { useTheme } from "@/hooks/use-theme";
import type { FeaturedProductItem } from "@/types/api";
import {
  getDiscountEndsSoonLabel,
  getProductDiscountLabel,
} from "@/utils/product-discount";
import { getVariantDisplayLabel, joinMetaParts } from "@/utils/variant-label";

interface FeaturedProductCardProps {
  item: FeaturedProductItem;
  onPressProduct: (productId: number) => void;
  onPressStore: (storeId: number) => void;
}

/**
 * Responsive grid card for `featuredProducts` from `GET /api/v1/customer/home`.
 */
export const FeaturedProductCard = memo(function FeaturedProductCard({
  item,
  onPressProduct,
  onPressStore,
}: FeaturedProductCardProps) {
  const { colors, radius, spacing } = useTheme();
  const hasPricePair =
    item.pricePiasters !== null && item.startingPricePiasters !== null;
  const discountLabel =
    hasPricePair && item.discountType !== null && item.discountValue !== null
      ? getProductDiscountLabel({
          pricePiasters: item.pricePiasters!,
          finalPricePiasters: item.startingPricePiasters!,
          discountType: item.discountType,
          discountValue: item.discountValue,
          discountEndsAt: item.discountEndsAt,
        })
      : null;
  const hasDiscount =
    hasPricePair && item.startingPricePiasters! < item.pricePiasters!;
  const discountEndsLabel = discountLabel
    ? getDiscountEndsSoonLabel(item.discountEndsAt)
    : null;

  return (
    <Pressable
      accessibilityRole="button"
      style={styles.flex}
      onPress={() => onPressProduct(item.productId)}
    >
      <Card elevated padding="md" style={[styles.card, { gap: spacing.sm }]}>
        <MediaThumb
          url={item.imageUrl}
          aspectRatio={1.25}
          fallbackIconSize={28}
        >
          {item.featuredLabel ? (
            <View
              style={[
                styles.labelOverlay,
                { top: spacing.xs, start: spacing.xs },
              ]}
            >
              <Badge label={item.featuredLabel} tone="secondary" />
            </View>
          ) : null}
          {discountLabel ? (
            <View
              style={[
                styles.labelOverlay,
                { top: spacing.xs, end: spacing.xs },
              ]}
            >
              <Badge label={discountLabel} tone="secondary" />
            </View>
          ) : null}
          {!item.isOpen ? (
            <View
              style={[
                styles.labelOverlay,
                { bottom: spacing.xs, start: spacing.xs },
              ]}
            >
              <Badge label={APP_STRINGS.home.closedCurrently} tone="neutral" />
            </View>
          ) : null}
        </MediaThumb>

        <View style={{ gap: spacing.xxs }}>
          <ThemedText variant="label" numberOfLines={1}>
            {item.name}
          </ThemedText>
          <ThemedText variant="small" color="muted" numberOfLines={1}>
            {joinMetaParts(
              getVariantDisplayLabel(
                item.variantLabel,
                item.name,
                item.variantCount,
              ),
              item.storeName,
            )}
          </ThemedText>
          {discountEndsLabel ? (
            <ThemedText variant="small" color="danger" numberOfLines={1}>
              {discountEndsLabel}
            </ThemedText>
          ) : null}
        </View>

        <View style={styles.footerRow}>
          <View style={styles.priceGroup}>
            {item.startingPricePiasters !== null ? (
              <PriceTag
                pricePiasters={item.startingPricePiasters}
                originalPricePiasters={hasDiscount ? item.pricePiasters : null}
                layout="row"
              />
            ) : null}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.storeName}
            hitSlop={6}
            onPress={(e) => {
              e.stopPropagation();
              onPressStore(item.storeId);
            }}
            style={[
              styles.storeBtn,
              {
                backgroundColor: colors.brand.primarySoft,
                borderRadius: radius.full,
              },
            ]}
          >
            <Ionicons
              name="storefront-outline"
              size={18}
              color={colors.brand.primary}
            />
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
    justifyContent: "space-between",
  },
  labelOverlay: {
    position: "absolute",
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  priceGroup: {
    flex: 1,
    alignItems: "flex-start",
  },
  storeBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderCurve: "continuous",
  },
});
