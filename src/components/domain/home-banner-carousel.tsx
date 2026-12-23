import { Image } from 'expo-image';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { API_BASE_URL } from '@/services/api/client';
import type { HomeBanner } from '@/types/api/otlobin';
import { resolveImageUrl } from '@/utils/formatters';

interface HomeBannerCarouselProps {
  banners: HomeBanner[];
  autoPlayMs?: number;
}

/**
 * Pure visual banner carousel sourced from `GET /api/v1/customer/home` banners.
 * Hides automatically when there are no active banners.
 */
export function HomeBannerCarousel({
  banners,
  autoPlayMs = 4000,
}: HomeBannerCarouselProps) {
  const { colors, radius, spacing } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const slideWidth = Math.max(windowWidth - spacing.lg * 2, 240);
  const slideHeight = Math.round(slideWidth * 0.46);

  const sortedBanners = useMemo(
    () => [...banners].sort((a, b) => a.sortOrder - b.sortOrder),
    [banners]
  );

  const listRef = useRef<FlatList<HomeBanner>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (sortedBanners.length <= 1 || isDragging) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % sortedBanners.length;
        listRef.current?.scrollToOffset({
          offset: next * slideWidth,
          animated: true,
        });
        return next;
      });
    }, autoPlayMs);
    return () => clearInterval(timer);
  }, [autoPlayMs, isDragging, slideWidth, sortedBanners.length]);

  if (sortedBanners.length === 0) {
    return null;
  }

  const safeActiveIndex = activeIndex < sortedBanners.length ? activeIndex : 0;

  const handleMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = Math.abs(event.nativeEvent.contentOffset.x);
    const nextIndex = Math.round(offsetX / slideWidth);
    if (nextIndex >= 0 && nextIndex < sortedBanners.length) {
      setActiveIndex(nextIndex);
    }
    setIsDragging(false);
  };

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
        onMomentumScrollEnd={handleMomentumScrollEnd}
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
