import { Platform } from 'react-native';

import { palette } from '@/theme/palette';
import type { CustomerDisplayStatus } from '@/types/api/otlobin';

/**
 * Tier 2 — Semantic Color Tokens (Light Mode Only).
 * Convention: `colors.[category].[role]`
 */
export const colors = {
  surface: {
    default: palette.surfaceBase,
    subtle: palette.surfaceSubtle,
    raised: palette.white,
    sunken: palette.surfaceSunken,
    inverse: palette.ink950,
    overlay: palette.ink950,
  },
  brand: {
    primary: palette.brandPrimary,
    primaryPressed: palette.brandPrimaryPressed,
    primarySoft: palette.brandPrimarySoft,
    inversePrimary: palette.brandInversePrimary,
    onPrimary: palette.brandOnPrimary,
    onPrimarySoft: palette.brandPrimary,
    secondary: palette.brandSecondary,
    secondaryPressed: palette.brandSecondaryPressed,
    secondarySoft: palette.brandSecondarySoft,
    onSecondary: palette.white,
    onSecondaryContainer: palette.brandOnSecondaryContainer,
    backdrop: palette.brandBackdrop,
  },
  text: {
    primary: palette.ink950,
    secondary: palette.neutralTextSecondary,
    muted: palette.neutralTextMuted,
    disabled: palette.neutralTextDisabled,
    inverse: palette.white,
    link: palette.linkBlue,
  },
  border: {
    default: palette.borderDefault,
    subtle: palette.borderSubtle,
    strong: palette.borderStrong,
    focus: palette.brandFocus,
    brand: palette.brandBackdrop,
  },
  status: {
    success: palette.success,
    onSuccess: palette.white,
    successSoft: palette.successSoft,
    warning: palette.warning,
    onWarning: palette.white,
    warningSoft: palette.warningSoft,
    danger: palette.danger,
    onDanger: palette.white,
    dangerSoft: palette.dangerSoft,
    info: palette.info,
    onInfo: palette.white,
    infoSoft: palette.infoSoft,
  },
  orderStatus: {
    awaiting_stores: {
      bg: palette.orderPreparingBg,
      text: palette.orderPreparingText,
      border: palette.orderPreparingBorder,
    },
    action_required: {
      bg: palette.orderActionBg,
      text: palette.orderActionText,
      border: palette.orderActionBorder,
    },
    preparing_order: {
      bg: palette.orderPreparingBg,
      text: palette.orderPreparingText,
      border: palette.orderPreparingBorder,
    },
    out_for_delivery: {
      bg: palette.orderDeliveryBg,
      text: palette.orderDeliveryText,
      border: palette.orderDeliveryBorder,
    },
    delivered: {
      bg: palette.orderDeliveredBg,
      text: palette.orderDeliveredText,
      border: palette.orderDeliveredBorder,
    },
    returning: {
      bg: palette.orderReturningBg,
      text: palette.orderReturningText,
      border: palette.orderReturningBorder,
    },
    returned: {
      bg: palette.orderReturnedBg,
      text: palette.orderReturnedText,
      border: palette.orderReturnedBorder,
    },
    cancelled: {
      bg: palette.orderCancelledBg,
      text: palette.orderCancelledText,
      border: palette.orderCancelledBorder,
    },
  } satisfies Record<CustomerDisplayStatus, { bg: string; text: string; border: string }>,
} as const;

export type ThemeColors = typeof colors;

/**
 * Tier 3 — Scale & Layout Tokens.
 */
export const fontFamily = {
  regular: 'IBMPlexSansArabic_400Regular',
  medium: 'IBMPlexSansArabic_500Medium',
  semibold: 'IBMPlexSansArabic_600SemiBold',
  bold: 'IBMPlexSansArabic_700Bold',
} as const;

export const typography = {
  display: {
    fontFamily: fontFamily.bold,
    fontSize: 28,
    lineHeight: 40,
  },
  h1: {
    fontFamily: fontFamily.bold,
    fontSize: 24,
    lineHeight: 34,
  },
  h2: {
    fontFamily: fontFamily.bold,
    fontSize: 20,
    lineHeight: 30,
  },
  title: {
    fontFamily: fontFamily.semibold,
    fontSize: 18,
    lineHeight: 26,
  },
  subtitle: {
    fontFamily: fontFamily.semibold,
    fontSize: 16,
    lineHeight: 24,
  },
  body: {
    fontFamily: fontFamily.regular,
    fontSize: 15,
    lineHeight: 24,
  },
  bodyMedium: {
    fontFamily: fontFamily.medium,
    fontSize: 15,
    lineHeight: 24,
  },
  label: {
    fontFamily: fontFamily.semibold,
    fontSize: 14,
    lineHeight: 20,
  },
  caption: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    lineHeight: 20,
  },
  small: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    lineHeight: 18,
  },
  price: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    lineHeight: 24,
  },
} as const;

export type TypographyVariant = keyof typeof typography;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const shadows = {
  none: 'none',
  sm: '0 1px 3px rgba(24, 24, 27, 0.06)',
  md: '0 4px 12px rgba(24, 24, 27, 0.08)',
  lg: '0 8px 24px rgba(24, 24, 27, 0.12)',
} as const;

export const layout = {
  maxContentWidth: 800,
  bottomTabInset: Platform.select({ ios: 50, android: 72, default: 60 }),
  hitSlop: { top: 8, bottom: 8, left: 8, right: 8 },
} as const;

export const theme = {
  colors,
  fontFamily,
  typography,
  spacing,
  radius,
  shadows,
  layout,
} as const;

export type AppTheme = typeof theme;
