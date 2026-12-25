import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/ui/themed-text';
import { APP_STRINGS } from '@/constants/strings';
import { useResponsive } from '@/hooks/use-responsive';
import { useTheme } from '@/hooks/use-theme';
import {
  useFeedbackStore,
  type DialogAction,
  type FeedbackTone,
} from '@/stores/feedback-store';

function getToneVisuals(
  tone: FeedbackTone,
  colors: ReturnType<typeof useTheme>['colors']
): {
  bg: string;
  fg: string;
  icon: keyof typeof Ionicons.glyphMap;
} {
  switch (tone) {
    case 'success':
      return {
        bg: colors.status.successSoft,
        fg: colors.status.success,
        icon: 'checkmark-circle-outline',
      };
    case 'danger':
      return {
        bg: colors.status.dangerSoft,
        fg: colors.status.danger,
        icon: 'alert-circle-outline',
      };
    case 'warning':
      return {
        bg: colors.status.warningSoft,
        fg: colors.status.warning,
        icon: 'warning-outline',
      };
    default:
      return {
        bg: colors.brand.primarySoft,
        fg: colors.brand.primary,
        icon: 'information-circle-outline',
      };
  }
}

export function AppDialog() {
  const { colors, radius, shadows, spacing } = useTheme();
  const { isTablet } = useResponsive();
  const reducedMotion = useReducedMotion();
  const current = useFeedbackStore((s) => s.dialogQueue[0] ?? null);
  const dismissDialog = useFeedbackStore((s) => s.dismissDialog);

  const progress = useSharedValue(0);

  useEffect(() => {
    if (!current) {
      progress.value = 0;
      return;
    }

    if (reducedMotion) {
      progress.value = 1;
      return;
    }

    progress.value = 0;
    progress.value = withTiming(1, {
      duration: 200,
      easing: Easing.out(Easing.cubic),
    });

    return () => {
      cancelAnimation(progress);
    };
  }, [current, progress, reducedMotion]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  const cardStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.94 + progress.value * 0.06 }],
  }));

  if (!current) {
    return null;
  }

  const tone = current.tone ?? 'info';
  const visuals = getToneVisuals(tone, colors);
  const dismissible = current.dismissible ?? true;

  const actions: DialogAction[] =
    current.actions && current.actions.length > 0
      ? current.actions
      : [
          {
            label: APP_STRINGS.common.ok,
            variant: tone === 'danger' ? 'danger' : 'primary',
          },
        ];

  const handleActionPress = (action: DialogAction) => {
    dismissDialog();
    if (action.onPress) {
      void Promise.resolve(action.onPress()).catch(() => undefined);
    }
  };

  const handleBackdropPress = () => {
    if (dismissible) {
      dismissDialog();
    }
  };

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleBackdropPress}>
      <View style={styles.root}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.backdrop,
            { backgroundColor: colors.surface.overlay },
            backdropStyle,
          ]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={handleBackdropPress}
            accessibilityRole="button"
            accessibilityLabel={APP_STRINGS.common.close}
          />
        </Animated.View>

        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.card,
            {
              backgroundColor: colors.surface.raised,
              borderColor: colors.border.subtle,
              borderRadius: radius.xl,
              maxWidth: isTablet ? 420 : 360,
              padding: spacing.xl,
              gap: spacing.lg,
              boxShadow: shadows.lg,
            },
            cardStyle,
          ]}>
          <View style={[styles.header, { gap: spacing.sm }]}>
            <View
              style={[
                styles.iconCircle,
                {
                  backgroundColor: visuals.bg,
                  borderRadius: radius.full,
                },
              ]}>
              <Ionicons name={visuals.icon} size={28} color={visuals.fg} />
            </View>

            <ThemedText variant="title" style={styles.centerText}>
              {current.title}
            </ThemedText>

            <ThemedText variant="body" color="secondary" style={styles.centerText}>
              {current.message}
            </ThemedText>
          </View>

          <View
            style={[
              actions.length === 2 ? styles.actionsRow : styles.actionsStack,
              { gap: spacing.sm },
            ]}>
            {actions.map((action, index) => (
              <Button
                key={`${action.label}-${index}`}
                title={action.label}
                variant={action.variant ?? 'primary'}
                fullWidth={actions.length !== 2}
                style={actions.length === 2 ? styles.flex1 : undefined}
                onPress={() => handleActionPress(action)}
              />
            ))}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  backdrop: {
    opacity: 0.45,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderWidth: 1,
    borderCurve: 'continuous',
  },
  header: {
    alignItems: 'center',
  },
  iconCircle: {
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    textAlign: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionsStack: {
    flexDirection: 'column',
  },
  flex1: {
    flex: 1,
  },
});
