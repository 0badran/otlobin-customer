import { Image } from 'expo-image';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { useResponsive } from '@/hooks/use-responsive';
import { useTheme } from '@/hooks/use-theme';
import { API_BASE_URL } from '@/services/api/client';
import type { HomeBanner } from '@/types/api/otlobin';
import { resolveImageUrl } from '@/utils/formatters';

interface HomeBannerCarouselProps {
  banners: HomeBanner[];
  autoPlayMs?: number;
}

const VIEWABILITY_CONFIG = {
  itemVisiblePercentThreshold: 60,
};

/**
 * Pure visual banner carousel sourced from `GET /api/v1/customer/home` banners.
 * Uses explicit LTR layout inside the pure-image viewport so paging offsets and
 * dot indicators remain 100% consistent across iOS, Android, and Web in RTL apps.
 * Hides automatically when there are no active banners.
 */
export function HomeBannerCarousel({
  banners,
  autoPlayMs = 4000,
}: HomeBannerCarouselProps) {
  const { colors, radius, spacing } = useTheme();
  const { contentWidth, horizontalPadding, isTablet } = useResponsive();
  const slideWidth = Math.max(contentWidth - horizontalPadding * 2, 240);
  const slideHeight = Math.min(Math.round(slideWidth * 0.46), isTablet ? 280 : 240);

  const sortedBanners = useMemo(
    () => [...banners].sort((a, b) => a.sortOrder - b.sortOrder),
    [banners]
  );

  const listRef = useRef<FlatList<HomeBanner>>(null);
  const activeIndexRef = useRef(0);
  const bannersCountRef = useRef(sortedBanners.length);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    bannersCountRef.current = sortedBanners.length;
  }, [sortedBanners.length]);

  const setSafeActiveIndex = useCallback((nextIndex: number) => {
    const count = bannersCountRef.current;
    if (count === 0) return;
    const clamped = Math.max(0, Math.min(nextIndex, count - 1));
    activeIndexRef.current = clamped;
    setActiveIndex(clamped);
  }, []);

  const handleViewableItemsChanged = useCallback<
    NonNullable<React.ComponentProps<typeof FlatList<HomeBanner>>['onViewableItemsChanged']>
  >(({ viewableItems }) => {
    const firstVisible = viewableItems.find(
      (token) => token.isViewable && typeof token.index === 'number'
    );
    if (firstVisible && typeof firstVisible.index === 'number') {
      activeIndexRef.current = firstVisible.index;
      setActiveIndex(firstVisible.index);
    }
  }, []);

  useEffect(() => {
    if (sortedBanners.length === 0) return;
    if (activeIndexRef.current >= sortedBanners.length) {
      setSafeActiveIndex(0);
      listRef.current?.scrollToOffset({ offset: 0, animated: false });
    }
  }, [sortedBanners.length, setSafeActiveIndex]);

  useEffect(() => {
    if (sortedBanners.length <= 1 || isDragging) return;
    const timer = setInterval(() => {
      const next = (activeIndexRef.current + 1) % sortedBanners.length;
      activeIndexRef.current = next;
      setActiveIndex(next);
      listRef.current?.scrollToIndex({
        index: next,
        animated: true,
      });
    }, autoPlayMs);
    return () => clearInterval(timer);
  }, [autoPlayMs, isDragging, sortedBanners.length]);

  const handleScrollEndDrag = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const velocityX = event.nativeEvent.velocity?.x ?? 0;
    if (Math.abs(velocityX) < 0.05) {
      setIsDragging(false);
    }
  };

  const handleMomentumScrollEnd = () => {
    setIsDragging(false);
  };

  const handleScrollToIndexFailed = (info: { index: number }) => {
    listRef.current?.scrollToOffset({
      offset: info.index * slideWidth,
      animated: true,
    });
  };

  if (sortedBanners.length === 0) {
    return null;
  }

  const safeActiveIndex = activeIndex < sortedBanners.length ? activeIndex : 0;

  return (
    <View
      style={[
        styles.wrapper,
        {
          borderRadius: radius.lg,
          backgroundColor: colors.surface.sunken,
        },
      ]}>
      <FlatList
        ref={listRef}
        data={sortedBanners}
        keyExtractor={(item) => String(item.id)}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScrollBeginDrag={() => setIsDragging(true)}
        onScrollEndDrag={handleScrollEndDrag}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        onScrollToIndexFailed={handleScrollToIndexFailed}
        viewabilityConfig={VIEWABILITY_CONFIG}
        onViewableItemsChanged={handleViewableItemsChanged}
        getItemLayout={(_, index) => ({
          length: slideWidth,
          offset: slideWidth * index,
          index,
        })}
        renderItem={({ item }) => {
          const uri = resolveImageUrl(item.imageUrl, API_BASE_URL);
          return (
            <View style={{ width: slideWidth, height: slideHeight }}>
              {uri ? (
                <Image
                  source={{ uri }}
                  style={styles.image}
                  contentFit="cover"
                  transition={200}
                />
              ) : null}
            </View>
          );
        }}
      />

      {sortedBanners.length > 1 ? (
        <View style={[styles.dotsRow, { gap: spacing.xs, bottom: spacing.sm }]}>
          {sortedBanners.map((banner, index) => {
            const active = index === safeActiveIndex;
            return (
              <View
                key={banner.id}
                style={[
                  styles.dot,
                  {
                    width: active ? 20 : 6,
                    backgroundColor: active
                      ? colors.brand.secondarySoft
                      : colors.text.inverse,
                    opacity: active ? 1 : 0.72,
                    borderRadius: radius.full,
                  },
                ]}
              />
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    overflow: 'hidden',
    borderCurve: 'continuous',
    direction: 'ltr',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  dotsRow: {
    position: 'absolute',
    start: 0,
    end: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    height: 6,
  },
});
