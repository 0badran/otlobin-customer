import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

import { layout, spacing } from '@/theme/tokens';

export interface ResponsiveMetrics {
  width: number;
  height: number;
  isLandscape: boolean;
  isTablet: boolean;
  isLargeTablet: boolean;
  horizontalPadding: number;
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
    const isLargeTablet = width >= layout.breakpoints.tabletLg;
    const isDesktop = width >= layout.breakpoints.desktop;

    const horizontalPadding = isLargeTablet
      ? spacing.xxl
      : isTablet
        ? spacing.xl
        : spacing.lg;

    const productColumns = isLargeTablet ? 4 : isTablet ? 3 : 2;
    const storeColumns = isDesktop ? 3 : isTablet ? 2 : 1;
    const searchColumns = isTablet ? 2 : 1;
    const ordersColumns = isLargeTablet ? 2 : 1;
    const contentWidth = Math.min(width, layout.maxContentWidth);

    return {
      width,
      height,
      isLandscape,
      isTablet,
      isLargeTablet,
      horizontalPadding,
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
