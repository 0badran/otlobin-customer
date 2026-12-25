import Ionicons from '@expo/vector-icons/Ionicons';
import { FlashList } from '@shopify/flash-list';
import { Stack, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { FilterChip } from '@/components/ui/filter-chip';
import { MediaThumb } from '@/components/ui/media-thumb';
import { PriceTag } from '@/components/ui/price-tag';
import { ResponsiveContainer } from '@/components/ui/responsive-container';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { TextField } from '@/components/ui/text-field';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS } from '@/constants/strings';
import { useCategories, useProductSearch } from '@/hooks/fetch-hooks/use-catalog';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useResponsive } from '@/hooks/use-responsive';
import { useTheme } from '@/hooks/use-theme';
import { getArabicErrorMessage } from '@/utils/api-errors';
import { getSearchPriceDiscountLabel } from '@/utils/product-discount';
import { getVariantDisplayLabel, joinMetaParts } from '@/utils/variant-label';

export default function SearchScreen() {
  const { push } = useRouter();
  const { colors, layout, spacing } = useTheme();
  const { width, horizontalPadding, searchColumns } = useResponsive();
  const sideMargin = Math.max(0, (width - layout.maxContentWidth) / 2);
  const effectivePaddingX = sideMargin + horizontalPadding;
  const gridGap = searchColumns > 1 ? spacing.md / 2 : 0;
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query.trim(), 300);
  const [categoryId, setCategoryId] = useState<number | null>(null);

  const { data: categoriesData } = useCategories();
  const { data, isLoading, error, refetch } = useProductSearch(debouncedQuery, categoryId);

  const results = data?.results ?? [];
  const categories = categoriesData?.categories ?? [];

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen options={{ title: APP_STRINGS.search.title }} />

      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surface.raised,
            borderBottomColor: colors.border.subtle,
            paddingHorizontal: horizontalPadding,
            paddingVertical: spacing.lg,
          },
        ]}>
        <ResponsiveContainer variant="wide" style={{ gap: spacing.md }}>
        <TextField
          placeholder={APP_STRINGS.search.placeholder}
          value={query}
          onChangeText={setQuery}
          autoFocus
          returnKeyType="search"
          leftSlot={<Ionicons name="search-outline" size={20} color={colors.text.muted} />}
          rightSlot={
            query.length > 0 ? (
              <Pressable onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={18} color={colors.text.muted} />
              </Pressable>
            ) : null
          }
        />

        {categories.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.sm }}>
            <FilterChip
              label={APP_STRINGS.common.all}
              active={categoryId === null}
              onPress={() => setCategoryId(null)}
              inactiveSurface="default"
            />
            {categories.map((cat) => {
              const active = categoryId === cat.id;
              return (
                <FilterChip
                  key={cat.id}
                  label={cat.nameAr}
                  active={active}
                  onPress={() => setCategoryId(active ? null : cat.id)}
                  inactiveSurface="default"
                />
              );
            })}
          </ScrollView>
        ) : null}
        </ResponsiveContainer>
      </View>

      <ThemedView style={styles.flex}>
        {debouncedQuery.length === 0 ? (
          <EmptyState icon="search-outline" title={APP_STRINGS.search.startPrompt} />
        ) : isLoading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={getArabicErrorMessage(error)} onRetry={refetch} />
        ) : (
          <FlashList
            key={`search-cols-${searchColumns}`}
            data={results}
            numColumns={searchColumns}
            keyExtractor={(item) => `${item.storeId}-${item.productId}`}
            contentContainerStyle={{
              paddingHorizontal: effectivePaddingX - gridGap,
              paddingVertical: spacing.lg,
            }}
            ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
            renderItem={({ item }) => {
              const discountLabel = getSearchPriceDiscountLabel(
                item.pricePiasters,
                item.startingPricePiasters
              );
              return (
                <View style={searchColumns > 1 ? { flex: 1, paddingHorizontal: gridGap } : undefined}>
                <Pressable onPress={() => push(`/product/${item.productId}`)}>
                  <Card elevated>
                    <View style={[styles.resultRow, { gap: spacing.md }]}>
                      <MediaThumb url={item.imageUrl} size={56} fallbackIconSize={22} />
                      <View style={{ flex: 1, gap: spacing.xxs }}>
                        <ThemedText variant="subtitle" numberOfLines={1}>
                          {item.name}
                        </ThemedText>
                        <ThemedText variant="caption" color="muted" numberOfLines={1}>
                          {joinMetaParts(
                            getVariantDisplayLabel(
                              item.variantLabel,
                              item.name,
                              item.variantCount
                            ),
                            item.storeName
                          )}
                        </ThemedText>
                        {discountLabel ? (
                          <Badge label={discountLabel} tone="secondary" />
                        ) : null}
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: spacing.xxs }}>
                        {item.startingPricePiasters !== null ? (
                          <>
                            {item.variantCount > 1 ? (
                              <ThemedText variant="small" color="muted">
                                {APP_STRINGS.search.startsFrom}
                              </ThemedText>
                            ) : null}
                            <PriceTag
                              pricePiasters={item.startingPricePiasters}
                              originalPricePiasters={discountLabel ? item.pricePiasters : null}
                              layout="row"
                              align="end"
                            />
                          </>
                        ) : (
                          <ThemedText variant="small" color="danger">
                            {APP_STRINGS.search.unavailablePrice}
                          </ThemedText>
                        )}
                      </View>
                    </View>
                  </Card>
                </Pressable>
                </View>
              );
            }}
            ListEmptyComponent={
              <EmptyState
                icon="alert-circle-outline"
                title={APP_STRINGS.search.emptyTitle}
                subtitle={APP_STRINGS.search.emptySubtitle}
              />
            }
          />
        )}
      </ThemedView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    borderBottomWidth: 1,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
