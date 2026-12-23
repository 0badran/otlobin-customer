/**
 * Tier 1 — Primitive Color Palette.
 * Raw hex values only; never import directly inside UI screens or components.
 * Always consume semantic tokens from `@/theme/tokens` via `useTheme()`.
 */
export const palette = {
  // Neutral & Ink
  ink950: '#18181B',
  white: '#FFFFFF',
  surfaceBase: '#FFFDFB',
  surfaceSubtle: '#FAF6F2',
  surfaceSunken: '#F0ECE8',
  neutralTextSecondary: '#52525B',
  neutralTextMuted: '#71717A',
  neutralTextDisabled: '#A1A1AA',
  borderDefault: '#E6E0DA',
  borderSubtle: '#F0ECE8',
  borderStrong: '#71717A',

  // Otlob In Brand Identity — Crimson, Gold & Fresh Green
  brandPrimary: '#C8102E',
  brandPrimaryPressed: '#A80D26',
  brandPrimarySoft: '#FFE5E9',
  brandInversePrimary: '#FF8A98',
  brandOnPrimary: '#FFFFFF',
  brandSecondary: '#9A5B00',
  brandSecondaryPressed: '#7D4A00',
  brandSecondarySoft: '#FFB800',
  brandOnSecondaryContainer: '#18181B',
  brandBackdrop: '#174554',
  brandFocus: '#C8102E',

  // Links & Semantic Statuses
  linkBlue: '#1466C4',
  success: '#006E38',
  successSoft: '#C8F7DC',
  warning: '#9A5B00',
  warningSoft: '#FFF0C2',
  danger: '#BA1A1A',
  dangerSoft: '#FFDAD6',
  info: '#17548F',
  infoSoft: '#E6F0FA',

  // Order Display Status Palette
  orderAwaitingBg: '#F0ECE8',
  orderAwaitingText: '#52525B',
  orderAwaitingBorder: '#D4CCC4',

  orderActionBg: '#FFF0C2',
  orderActionText: '#7D4A00',
  orderActionBorder: '#E5BD4D',

  orderPreparingBg: '#FFE5E9',
  orderPreparingText: '#9E0C24',
  orderPreparingBorder: '#FF8A98',

  orderDeliveryBg: '#D3E5FA',
  orderDeliveryText: '#14497D',
  orderDeliveryBorder: '#92B0D0',

  orderDeliveredBg: '#C8F7DC',
  orderDeliveredText: '#006E38',
  orderDeliveredBorder: '#7CD9A6',

  orderReturningBg: '#E6DEF9',
  orderReturningText: '#453385',
  orderReturningBorder: '#AFA4D2',

  orderReturnedBg: '#F5DCE9',
  orderReturnedText: '#74294F',
  orderReturnedBorder: '#C99FB5',

  orderCancelledBg: '#E5DCD2',
  orderCancelledText: '#574E45',
  orderCancelledBorder: '#B5ACA2',
} as const;
