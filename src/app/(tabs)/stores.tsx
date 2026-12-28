import { FlashList } from '@shopify/flash-list';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppTopHeader } from '@/components/domain/app-top-header';
import { StoreCard } from '@/components/domain/store-card';
import { FilterChip } from '@/components/ui/filter-chip';
import { SearchInput } from '@/components/ui/search-input';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS } from '@/constants/strings';
import { useCategories, useStores } from '@/hooks/fetch-hooks/use-catalog';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useResponsive } from '@/hooks/use-responsive';
import { useSelectedAddress } from '@/hooks/use-selected-address';
import { useTheme } from '@/hooks/use-theme';
import { getArabicErrorMessage } from '@/utils/api-errors';
import { formatStoresCount } from '@/utils/formatters';

export default function StoresTabScreen() {
  const { categoryId: categoryParam } = useLocalSearchParams<{ categoryId?: string }>();
  const { push, setParams } = useRouter();
  const { colors, layout, spacing } = useTheme();
  const { width, isTablet, useTopNav, storeColumns } = useResponsive();
  const [listContainerWidth, setListContainerWidth] = useState(0);
  const sectionPaddingX = isTablet ? spacing.xl : spacing.lg;
  const effectiveWidth = listContainerWidth > 0 ? listContainerWidth : width;
  const sideMargin = Math.max(0, (effectiveWidth - layout.maxContentWidth) / 2);
  const effectivePaddingX = sideMargin + sectionPaddingX;
  const gridGap = storeColumns > 1 ? spacing.md / 2 : 0;

  const selectedCategoryId = useMemo(() => {
    if (!categoryParam) return null;
    const parsed = Number(categoryParam);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [categoryParam]);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  const { selectedAddress } = useSelectedAddress();
  const { data: categoriesData } = useCategories();

  const {
    data: storesData,
    isLoading,
    error,
    refetch,
    isRefetching,
  } = useStores({
    categoryId: selectedCategoryId,
    search: debouncedSearch,
    lat: selectedAddress?.lat,
    lng: selectedAddress?.lng,
  });

  const categories = useMemo(
    () => [...(categoriesData?.categories ?? [])].sort((a, b) => a.sortOrder - b.sortOrder),
    [categoriesData?.categories]
  );
  const stores = storesData?.stores ?? [];

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView
        edges={['top', 'left', 'right']}
        style={[styles.flex, { backgroundColor: colors.surface.raised }]}>
        <AppTopHeader />

        <ThemedView
          style={styles.flex}
          onLayout={(e) => {
            const nextWidth = Math.round(e.nativeEvent.layout.width);
            if (nextWidth > 0 && nextWidth !== listContainerWidth) {
              setListContainerWidth(nextWidth);
            }
          }}>
          <FlashList
            key={`stores-cols-${storeColumns}`}
            data={stores}
            numColumns={storeColumns}
            keyExtractor={(item) => String(item.id)}
            maintainVisibleContentPosition={{ disabled: true }}
            contentInsetAdjustmentBehavior="never"
            automaticallyAdjustContentInsets={false}
            contentContainerStyle={{
              paddingHorizontal: effectivePaddingX - gridGap,
              paddingTop: spacing.lg,
              paddingBottom: useTopNav ? spacing.xl : spacing.xxxl + 40,
            }}
            ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={() => void refetch()}
                tintColor={colors.brand.secondary}
              />
            }
            ListHeaderComponent={
              <View
                style={{
                  gap: isTablet ? spacing.lg : spacing.md,
                  marginBottom: isTablet ? spacing.lg : spacing.md,
                  paddingHorizontal: gridGap,
                }}>
                {/* Title + live store count */}
                <View style={styles.titleRow}>
                  <ThemedText variant="h2">{APP_STRINGS.home.availableStoresTitle}</ThemedText>
                  {!isLoading && storesData ? (
                    <ThemedText variant="small" color="muted">
                      {formatStoresCount(stores.length)}
                    </ThemedText>
                  ) : null}
                </View>

                {/* Pill Search Input */}
                <SearchInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder={APP_STRINGS.home.storesSearchPlaceholder}
                />

                {/* Category Filter Chips */}
                {categories.length > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: spacing.sm }}>
                    <FilterChip
                      label={APP_STRINGS.common.all}
                      active={selectedCategoryId === null}
                      onPress={() => setParams({ categoryId: undefined })}
                      inactiveTextColor="secondary"
                      size="md"
                    />

                    {categories.map((cat) => {
                      const active = selectedCategoryId === cat.id;
                      return (
                        <FilterChip
                          key={cat.id}
                          label={cat.name}
                          active={active}
                          onPress={() =>
                            setParams({ categoryId: active ? undefined : String(cat.id) })
                          }
                          inactiveTextColor="secondary"
                          size="md"
                        />
                      );
                    })}
                  </ScrollView>
                ) : null}
              </View>
            }
            renderItem={({ item }) => (
              <View style={storeColumns > 1 ? { flex: 1, paddingHorizontal: gridGap } : undefined}>
                <StoreCard
                  store={item}
                  fillHeight={storeColumns > 1}
                  onPress={(id) => push(`/store/${id}`)}
                />
              </View>
            )}
            ListEmptyComponent={
              isLoading ? (
                <LoadingState />
              ) : error ? (
                <ErrorState message={getArabicErrorMessage(error)} onRetry={refetch} />
              ) : (
                <EmptyState
                  icon="storefront-outline"
                  title={APP_STRINGS.home.emptyStoresTitle}
                  subtitle={APP_STRINGS.home.emptyStoresSubtitle}
                />
              )
            }
          />
        </ThemedView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
