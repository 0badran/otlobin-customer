import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  LinearTransition,
  ZoomIn,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Card } from '@/components/ui/card';
import { ThemedText } from '@/components/ui/themed-text';
import { APP_STRINGS } from '@/constants/strings';
import { useTheme } from '@/hooks/use-theme';
import type { TimelineStepItem } from '@/utils/order-tracking';

function ActiveStepPulseIcon({
  icon,
  tone,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  tone: 'brand' | 'warning' | 'danger';
}) {
  const { colors, radius } = useTheme();
  const reducedMotion = useReducedMotion();
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      pulse.value = 0;
      return;
    }

    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1300, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 0 })
      ),
      -1,
      false
    );

    return () => {
      cancelAnimation(pulse);
    };
  }, [pulse, reducedMotion]);

  const haloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulse.value * 0.42 }],
    opacity: (1 - pulse.value) * 0.32,
  }));

  const bgColor =
    tone === 'danger'
      ? colors.status.danger
      : tone === 'warning'
        ? colors.status.warning
        : colors.brand.primary;

  const fgColor =
    tone === 'danger'
      ? colors.status.onDanger
      : tone === 'warning'
        ? colors.status.onWarning
        : colors.brand.onPrimary;

  return (
    <View style={styles.circleWrapper}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.pulseHalo,
          {
            backgroundColor: bgColor,
            borderRadius: radius.full,
          },
          haloStyle,
        ]}
      />
      <View
        style={[
          styles.stepCircle,
          {
            backgroundColor: bgColor,
            borderRadius: radius.full,
          },
        ]}>
        <Ionicons name={icon} size={18} color={fgColor} />
      </View>
    </View>
  );
}

interface TrackingTimelineCardProps {
  steps: TimelineStepItem[];
}

export function TrackingTimelineCard({ steps }: TrackingTimelineCardProps) {
  const { colors, radius, spacing } = useTheme();

  return (
    <Card elevated style={{ gap: spacing.lg }}>
      <ThemedText variant="subtitle">
        {APP_STRINGS.orders.orderStatusSectionTitle}
      </ThemedText>

      <View>
        {steps.map((step, index) => {
          const isLast = index === steps.length - 1;
          const isCompleted = step.state === 'completed';
          const isActive =
            step.state === 'active' ||
            step.state === 'warning' ||
            step.state === 'danger';

          const titleColor =
            step.state === 'active'
              ? colors.brand.primary
              : step.state === 'danger'
                ? colors.status.danger
                : step.state === 'warning'
                  ? colors.status.warning
                  : step.state === 'completed'
                    ? colors.text.primary
                    : colors.text.muted;

          return (
            <Animated.View
              key={step.key}
              entering={FadeInDown.delay(index * 55).duration(240)}
              layout={LinearTransition.springify().damping(18).stiffness(140)}
              style={[styles.stepRow, { gap: spacing.md }]}>
              <View style={styles.indicatorColumn}>
                {step.state === 'active' ? (
                  <ActiveStepPulseIcon icon={step.icon} tone="brand" />
                ) : step.state === 'warning' ? (
                  <ActiveStepPulseIcon icon={step.icon} tone="warning" />
                ) : step.state === 'danger' ? (
                  <View
                    style={[
                      styles.stepCircle,
                      {
                        backgroundColor: colors.status.danger,
                        borderRadius: radius.full,
                      },
                    ]}>
                    <Ionicons
                      name={step.icon}
                      size={18}
                      color={colors.status.onDanger}
                    />
                  </View>
                ) : isCompleted ? (
                  <View
                    style={[
                      styles.stepCircle,
                      {
                        backgroundColor: colors.status.success,
                        borderRadius: radius.full,
                      },
                    ]}>
                    <Ionicons
                      name="checkmark"
                      size={18}
                      color={colors.status.onSuccess}
                    />
                  </View>
                ) : (
                  <View
                    style={[
                      styles.stepCircle,
                      {
                        backgroundColor: colors.surface.sunken,
                        borderRadius: radius.full,
                      },
                    ]}>
                    <Ionicons
                      name={step.icon}
                      size={17}
                      color={colors.text.muted}
                    />
                  </View>
                )}

                {!isLast ? (
                  <View
                    style={[
                      styles.connectorLine,
                      {
                        backgroundColor: isCompleted
                          ? colors.status.success
                          : colors.border.subtle,
                        marginVertical: spacing.xs,
                      },
                    ]}
                  />
                ) : null}
              </View>

              <View
                style={{
                  flex: 1,
                  paddingBottom: isLast ? 0 : spacing.xl,
                  gap: 2,
                }}>
                <ThemedText variant="subtitle" style={{ color: titleColor }}>
                  {step.title}
                </ThemedText>
                {step.subtitles.map((line, subIndex) => (
                  <ThemedText
                    key={`${step.key}-sub-${subIndex}`}
                    variant="caption"
                    color="muted">
                    {line}
                  </ThemedText>
                ))}
              </View>

              <View style={styles.metaColumn}>
                {step.state === 'active' || step.state === 'warning' ? (
                  <Animated.View
                    entering={ZoomIn.duration(220)}
                    style={{
                      backgroundColor: colors.brand.secondarySoft,
                      borderRadius: radius.full,
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.xxs,
                    }}>
                    <ThemedText
                      variant="small"
                      style={{ color: colors.brand.onSecondaryContainer }}>
                      {APP_STRINGS.orders.nowBadge}
                    </ThemedText>
                  </Animated.View>
                ) : isCompleted || isActive ? (
                  step.timestamp ? (
                    <ThemedText variant="small" color="muted">
                      {step.timestamp}
                    </ThemedText>
                  ) : null
                ) : null}
              </View>
            </Animated.View>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  stepRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  indicatorColumn: {
    alignItems: 'center',
    width: 40,
  },
  circleWrapper: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseHalo: {
    position: 'absolute',
    width: 38,
    height: 38,
  },
  stepCircle: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connectorLine: {
    width: 2,
    flex: 1,
    minHeight: 20,
  },
  metaColumn: {
    paddingTop: 6,
    alignItems: 'flex-end',
  },
});
