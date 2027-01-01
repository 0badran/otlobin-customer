import { Image } from "expo-image";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  FlatList,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { useResponsive } from "@/hooks/use-responsive";
import { useTheme } from "@/hooks/use-theme";
import { API_BASE_URL } from "@/services/api/client";
import type { HomeBanner } from "@/types/api";
import { resolveImageUrl } from "@/utils/formatters";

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
  const { contentWidth, isTablet, bannerHeight } = useResponsive();
  const fallbackPadding = isTablet ? spacing.xl : spacing.lg;
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const slideWidth = Math.max(
    measuredWidth || contentWidth - fallbackPadding * 2,
    240,
  );
  const slideHeight = bannerHeight;

  const handleWrapperLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    if (nextWidth > 0) {
      setMeasuredWidth((prev) => (prev === nextWidth ? prev : nextWidth));
    }
  }, []);

  const sortedBanners = useMemo(
    () => [...banners].sort((a, b) => a.sortOrder - b.sortOrder),
    [banners],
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
    NonNullable<
      React.ComponentProps<
        typeof FlatList<HomeBanner>
      >["onViewableItemsChanged"]
    >
  >(({ viewableItems }) => {
    const firstVisible = viewableItems.find(
      (token) => token.isViewable && typeof token.index === "number",
    );
    if (firstVisible && typeof firstVisible.index === "number") {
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
    if (sortedBanners.length === 0) return;
    listRef.current?.scrollToOffset({
      offset: activeIndexRef.current * slideWidth,
      animated: false,
    });
  }, [slideWidth, sortedBanners.length]);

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

  const handleScrollEndDrag = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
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
      onLayout={handleWrapperLayout}
      style={[
        styles.wrapper,
        {
          height: slideHeight,
          borderRadius: radius.lg,
          backgroundColor: colors.surface.sunken,
        },
      ]}
    >
      <FlatList
        ref={listRef}
        data={sortedBanners}
        extraData={`${slideWidth}x${slideHeight}`}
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

      <View
        pointerEvents="none"
        style={[styles.overlay, { width: slideWidth, height: slideHeight }]}
      >
        <Svg
          key={`scrim-${slideWidth}x${slideHeight}`}
          width={slideWidth}
          height={slideHeight}
          viewBox={`0 0 ${slideWidth} ${slideHeight}`}
        >
          <Defs>
            <LinearGradient
              id="bannerBottomScrim"
              x1={0}
              y1={0}
              x2={0}
              y2={slideHeight}
              gradientUnits="userSpaceOnUse"
            >
              <Stop
                offset={0}
                stopColor={colors.surface.overlay}
                stopOpacity={0}
              />
              <Stop
                offset={0.55}
                stopColor={colors.surface.overlay}
                stopOpacity={0.15}
              />
              <Stop
                offset={1}
                stopColor={colors.surface.overlay}
                stopOpacity={0.6}
              />
            </LinearGradient>
          </Defs>
          <Rect
            x={0}
            y={0}
            width={slideWidth}
            height={slideHeight}
            fill="url(#bannerBottomScrim)"
          />
        </Svg>
      </View>

      {sortedBanners.length > 1 ? (
        <View style={[styles.dotsRow, { gap: spacing.xs, bottom: spacing.md }]}>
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
                    opacity: active ? 1 : 0.6,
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
    overflow: "hidden",
    borderCurve: "continuous",
    direction: "ltr",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
  },
  dotsRow: {
    position: "absolute",
    start: 0,
    end: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    height: 6,
  },
});
