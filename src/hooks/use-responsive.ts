import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

import { layout, spacing } from '@/theme/tokens';

export interface ResponsiveMetrics {
  width: number;
  height: number;
  isLandscape: boolean;
  isTablet: boolean;
  isLargeTablet: boolean;
  useTopNav: boolean;
  horizontalPadding: number;
  bannerHeight: number;
  categorySize: number;
  productImageHeight: number;
  productColumns: number;
  storeColumns: number;
  searchColumns: number;
  ordersColumns: number;
  contentWidth: number;
}

/**
 * Reactive viewport metrics driven by `useWindowDimensions()`.
 * Updates live on rotation and iPad Split View / Slide Over resizes.
 */
export function useResponsive(): ResponsiveMetrics {
  const { width, height } = useWindowDimensions();

  return useMemo(() => {
    const isLandscape = width > height;
    const isTablet = width >= layout.breakpoints.tablet;
    const useTopNav = width >= layout.breakpoints.tabletNav;
    const isLargeTablet = width >= layout.breakpoints.tabletLg;

    const horizontalPadding = isLargeTablet
      ? spacing.xxl
      : isTablet
        ? spacing.xl
        : spacing.lg;

    const bannerHeight = !isTablet
      ? 160
      : isLandscape
        ? Math.min(320, Math.max(240, Math.round(height * 0.36)))
        : useTopNav
          ? Math.min(300, Math.round(width * 0.38))
          : Math.min(280, Math.max(190, Math.round(width * 0.38)));

    const categorySize = isTablet ? 80 : 64;
    const productImageHeight = isTablet ? 128 : 112;

    const productColumns = isTablet ? 3 : 2;
    const storeColumns = isTablet ? 2 : 1;
    const searchColumns = isTablet ? 2 : 1;
    const ordersColumns = isLargeTablet ? 2 : 1;
    const contentWidth = Math.min(width, layout.maxContentWidth);

    return {
      width,
      height,
      isLandscape,
      isTablet,
      isLargeTablet,
      useTopNav,
      horizontalPadding,
      bannerHeight,
      categorySize,
      productImageHeight,
      productColumns,
      storeColumns,
      searchColumns,
      ordersColumns,
      contentWidth,
    };
  }, [width, height]);
}

/**
 * Splits a flat array into rows of length `columns` for responsive multi-column grids.
 */
export function chunkItems<T>(items: T[], columns: number): T[][] {
  const safeColumns = Math.max(1, Math.floor(columns));
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += safeColumns) {
    rows.push(items.slice(i, i + safeColumns));
  }
  return rows;
}
