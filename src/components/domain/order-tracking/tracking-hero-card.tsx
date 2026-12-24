import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  LinearTransition,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/ui/themed-text';
import { useTheme } from '@/hooks/use-theme';
import type { TrackingHeroConfig } from '@/utils/order-tracking';

function HeroStatusIcon({
  icon,
  color,
  animate,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  animate: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const offset = useSharedValue(0);

  useEffect(() => {
    if (!animate || reducedMotion) {
      offset.value = 0;
      return;
    }

    offset.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 900, easing: Easing.inOut(Easing.sin) }),
        withTiming(4, { duration: 900, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );

    return () => {
      cancelAnimation(offset);
    };
  }, [animate, offset, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Ionicons name={icon} size={24} color={color} />
    </Animated.View>
  );
}

interface TrackingHeroCardProps {
  config: TrackingHeroConfig;
  addressLine: string | null;
}

export function TrackingHeroCard({ config, addressLine }: TrackingHeroCardProps) {
  const { colors, radius, spacing } = useTheme();

  return (
    <Animated.View
      layout={LinearTransition.springify().damping(18).stiffness(140)}
      style={[
        styles.card,
        {
          backgroundColor: config.bg,
          borderRadius: radius.xl,
          padding: spacing.xl,
          gap: spacing.sm,
        },
      ]}>
      <View style={styles.rowBetween}>
        <View
          style={{
            backgroundColor: colors.surface.raised,
            borderRadius: radius.full,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.xs,
          }}>
          <ThemedText variant="small" style={{ color: config.accent }}>
            {config.pillText}
          </ThemedText>
        </View>

        <HeroStatusIcon
          icon={config.icon}
          color={config.accent}
          animate={config.animateIcon}
        />
      </View>

      <ThemedText variant="h2" style={{ color: config.accent, marginTop: spacing.xs }}>
        {config.headline}
      </ThemedText>

      {addressLine ? (
        <View style={[styles.row, { gap: spacing.xs }]}>
          <Ionicons name="location-outline" size={16} color={config.accent} />
          <ThemedText
            variant="caption"
            style={{ color: config.accent, flex: 1 }}
            numberOfLines={2}>
            {addressLine}
          </ThemedText>
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderCurve: 'continuous',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
