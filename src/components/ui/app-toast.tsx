import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { ThemedText } from '@/components/ui/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { useFeedbackStore, type FeedbackTone } from '@/stores/feedback-store';

function getToastToneVisuals(
  tone: FeedbackTone,
  colors: ReturnType<typeof useTheme>['colors']
): {
  bg: string;
  fg: string;
  border: string;
  icon: keyof typeof Ionicons.glyphMap;
} {
  switch (tone) {
    case 'success':
      return {
        bg: colors.status.successSoft,
        fg: colors.status.success,
        border: colors.status.successSoft,
        icon: 'checkmark-circle',
      };
    case 'danger':
      return {
        bg: colors.status.dangerSoft,
        fg: colors.status.danger,
        border: colors.status.dangerSoft,
        icon: 'alert-circle',
      };
    case 'warning':
      return {
        bg: colors.status.warningSoft,
        fg: colors.status.warning,
        border: colors.status.warningSoft,
        icon: 'warning',
      };
    default:
      return {
        bg: colors.brand.primarySoft,
        fg: colors.brand.primary,
        border: colors.border.subtle,
        icon: 'information-circle',
      };
  }
}

export function AppToast() {
  const { colors, radius, shadows, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();

  const toast = useFeedbackStore((s) => s.toast);
  const dismissToast = useFeedbackStore((s) => s.dismissToast);

  const translateY = useSharedValue(-28);
  const opacity = useSharedValue(0);

  const dismissById = useCallback(
    (id: number) => {
      dismissToast(id);
    },
    [dismissToast]
  );

  useEffect(() => {
    if (!toast) {
      cancelAnimation(translateY);
      cancelAnimation(opacity);
      translateY.value = -28;
      opacity.value = 0;
      return;
    }

    const activeId = toast.id;
    const durationMs = toast.durationMs ?? 2800;

    if (reducedMotion) {
      translateY.value = 0;
      opacity.value = 1;
    } else {
      translateY.value = -28;
      opacity.value = 0;
      translateY.value = withTiming(0, {
        duration: 240,
        easing: Easing.out(Easing.cubic),
      });
      opacity.value = withTiming(1, {
        duration: 200,
        easing: Easing.out(Easing.cubic),
      });
    }

    const timer = setTimeout(() => {
      if (reducedMotion) {
        dismissById(activeId);
        return;
      }
      translateY.value = withTiming(-24, {
        duration: 180,
        easing: Easing.in(Easing.cubic),
      });
      opacity.value = withTiming(
        0,
        {
          duration: 180,
          easing: Easing.in(Easing.cubic),
        },
        (finished) => {
          if (finished) {
            scheduleOnRN(dismissById, activeId);
          }
        }
      );
    }, durationMs);

    // Failsafe timer in case the exit worklet callback is interrupted
    const fallbackTimer = setTimeout(() => {
      dismissById(activeId);
    }, durationMs + 320);

    return () => {
      clearTimeout(timer);
      clearTimeout(fallbackTimer);
      cancelAnimation(translateY);
      cancelAnimation(opacity);
    };
  }, [dismissById, opacity, reducedMotion, toast, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  if (!toast) {
    return null;
  }

  const tone = toast.tone ?? 'info';
  const visuals = getToastToneVisuals(tone, colors);

  const handleActionPress = () => {
    const action = toast.action;
    dismissToast(toast.id);
    if (action) {
      action.onPress();
    }
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.container,
        {
          top: insets.top + spacing.sm,
          paddingHorizontal: spacing.lg,
        },
      ]}>
      <Animated.View style={[styles.animatedWrap, animatedStyle]}>
        <Pressable
          onPress={() => dismissToast(toast.id)}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={[
            styles.card,
            {
              backgroundColor: colors.surface.raised,
              borderColor: visuals.border,
              borderRadius: radius.full,
              paddingVertical: spacing.sm,
              paddingHorizontal: spacing.md,
              gap: spacing.sm,
              boxShadow: shadows.lg,
            },
          ]}>
          <View
            style={[
              styles.iconCircle,
              {
                backgroundColor: visuals.bg,
                borderRadius: radius.full,
              },
            ]}>
            <Ionicons name={visuals.icon} size={18} color={visuals.fg} />
          </View>

          <ThemedText variant="label" numberOfLines={2} style={styles.message}>
            {toast.message}
          </ThemedText>

          {toast.action ? (
            <Pressable
              hitSlop={6}
              onPress={(e) => {
                e.stopPropagation();
                handleActionPress();
              }}
              style={[
                styles.actionPill,
                {
                  backgroundColor: colors.brand.primarySoft,
                  borderRadius: radius.full,
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.xs,
                },
              ]}>
              <ThemedText
                variant="small"
                style={{ color: colors.brand.primary }}>
                {toast.action.label}
              </ThemedText>
            </Pressable>
          ) : null}
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    start: 0,
    end: 0,
    zIndex: 1100,
    alignItems: 'center',
  },
  animatedWrap: {
    width: '100%',
    maxWidth: 420,
  },
  card: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderCurve: 'continuous',
  },
  iconCircle: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    flex: 1,
    flexShrink: 1,
  },
  actionPill: {
    borderCurve: 'continuous',
  },
});
