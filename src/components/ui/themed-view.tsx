import { View, type ViewProps } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import type { ThemeColors } from '@/theme/tokens';

export type SurfaceRole = keyof ThemeColors['surface'];

export interface ThemedViewProps extends ViewProps {
  surface?: SurfaceRole;
}

export function ThemedView({ surface = 'default', style, ...rest }: ThemedViewProps) {
  const { colors } = useTheme();
  return <View style={[{ backgroundColor: colors.surface[surface] }, style]} {...rest} />;
}
