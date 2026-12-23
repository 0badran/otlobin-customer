import React, { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  Extrapolation,
  cancelAnimation,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Defs, G, Mask, Path, Rect, type GProps } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

import { ThemedText } from "@/components/ui/themed-text";
import { APP_STRINGS } from "@/constants/strings";
import { useTheme } from "@/hooks/use-theme";

export type SplashExitMode = "scale-fade" | "zoom-out" | "slide-up";

export interface AnimatedSplashOverlayProps {
  /** Whether fonts & persisted app state are ready to reveal underneath. */
  isAppReady: boolean;
  /** Whether custom fonts finished loading so the wordmark never flashes a fallback font. */
  fontsReady?: boolean;
  /** Called on first layout paint so Native Splash can hide with zero flicker. */
  onReadyToReveal: () => void;
  /** Called after the exit animation finishes so the overlay unmounts. */
  onFinish: () => void;
  /** Exit transition style. Defaults to 'scale-fade'. */
  exitMode?: SplashExitMode;
}

type AnimatedGProps = GProps & {
  /** Native Fabric prop on RNSVGGroup (6-element affine matrix [a, b, c, d, e, f]). */
  matrix?: number[];
};

const AnimatedG = Animated.createAnimatedComponent(
  G as React.ComponentType<AnimatedGProps>,
);

// Luminance mask constants for SVG <Mask> (not UI theme colors)
const MASK_REVEAL = "white";
const MASK_CONCEAL = "black";

const HOLD_BEFORE_EXIT_MS = 2250;
const RING_DELAY_MS = 1180;
const RING_DURATION_MS = 1200;
const EXIT_DURATION_MS = 400;

/**
 * Computes a 2D SVG affine matrix [a, b, c, d, e, f] applying
 * translate(tx, ty), rotate(rotateDeg), scale(scaleX, scaleY) around pivot (cx, cy).
 */
function buildPivotMatrix(
  cx: number,
  cy: number,
  tx: number,
  ty: number,
  rotateDeg: number,
  scaleX: number,
  scaleY: number,
): number[] {
  "worklet";
  const rad = (rotateDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const a = cos * scaleX;
  const b = sin * scaleX;
  const c = -sin * scaleY;
  const d = cos * scaleY;
  const e = cx + tx - a * cx - c * cy;
  const f = cy + ty - b * cx - d * cy;
  return [a, b, c, d, e, f];
}

/**
 * Seamless assembly launch splash overlay: scattered vector parts glide smoothly
 * together into the Otlob in brand mark on a clean surface background, then fade out.
 */
export function AnimatedSplashOverlay({
  isAppReady,
  fontsReady = true,
  onReadyToReveal,
  onFinish,
  exitMode = "scale-fade",
}: AnimatedSplashOverlayProps) {
  const { colors, fontFamily, radius, spacing } = useTheme();
  const reducedMotion = useReducedMotion();

  const [isExiting, setIsExiting] = useState(false);
  const [cycleCompleted, setCycleCompleted] = useState(false);
  const hasRevealedRef = useRef(false);
  const hasStartedExitRef = useRef(false);
  const hasFinishedRef = useRef(false);
  const hasStartedWordmarkRef = useRef(false);

  const finishOnce = useCallback(() => {
    if (hasFinishedRef.current) return;
    hasFinishedRef.current = true;
    onFinish();
  }, [onFinish]);

  // Assembly animation drivers (0 = scattered/hidden → 1 = locked in place)
  const basketProgress = useSharedValue(reducedMotion ? 1 : 0);
  const handleProgress = useSharedValue(reducedMotion ? 1 : 0);
  const produceProgress = useSharedValue(reducedMotion ? 1 : 0);
  const leafProgress = useSharedValue(reducedMotion ? 1 : 0);
  const speed1Progress = useSharedValue(reducedMotion ? 1 : 0);
  const speed2Progress = useSharedValue(reducedMotion ? 1 : 0);
  const speed3Progress = useSharedValue(reducedMotion ? 1 : 0);
  const lockPulse = useSharedValue(1);
  const ringProgress = useSharedValue(0);

  // Wordmark drivers (waits for fontsReady so IBM Plex Sans Arabic is crisp immediately)
  const wordmarkTranslateY = useSharedValue(reducedMotion ? 0 : 22);
  const wordmarkOpacity = useSharedValue(reducedMotion ? 1 : 0);

  // Exit transition drivers
  const overlayOpacity = useSharedValue(1);
  const logoScale = useSharedValue(1);
  const logoTranslateY = useSharedValue(0);
  const logoOpacity = useSharedValue(1);

  const handleLayout = useCallback(() => {
    if (hasRevealedRef.current) return;
    hasRevealedRef.current = true;
    onReadyToReveal();
  }, [onReadyToReveal]);

  // Phase 1: Assemble scattered logo pieces immediately on mount
  useEffect(() => {
    if (reducedMotion) {
      const timer = setTimeout(() => {
        setCycleCompleted(true);
      }, 350);
      return () => clearTimeout(timer);
    }

    basketProgress.value = withTiming(1, {
      duration: 700,
      easing: Easing.out(Easing.cubic),
    });

    handleProgress.value = withDelay(
      170,
      withTiming(1, {
        duration: 700,
        easing: Easing.bezier(0.22, 1.15, 0.36, 1),
      }),
    );

    leafProgress.value = withDelay(
      270,
      withTiming(1, {
        duration: 800,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
      }),
    );

    produceProgress.value = withDelay(
      330,
      withTiming(1, {
        duration: 700,
        easing: Easing.bezier(0.34, 1.56, 0.64, 1),
      }),
    );

    speed1Progress.value = withDelay(
      530,
      withTiming(1, {
        duration: 480,
        easing: Easing.bezier(0.34, 1.25, 0.64, 1),
      }),
    );

    speed2Progress.value = withDelay(
      650,
      withTiming(1, {
        duration: 480,
        easing: Easing.bezier(0.34, 1.25, 0.64, 1),
      }),
    );

    speed3Progress.value = withDelay(
      770,
      withTiming(1, {
        duration: 480,
        easing: Easing.bezier(0.34, 1.25, 0.64, 1),
      }),
    );

    lockPulse.value = withDelay(
      1080,
      withSequence(
        withTiming(1.04, {
          duration: 160,
          easing: Easing.out(Easing.quad),
        }),
        withTiming(1, {
          duration: 220,
          easing: Easing.inOut(Easing.quad),
        }),
      ),
    );

    // Slower, calm golden background pulse once the mark locks together
    ringProgress.value = withDelay(
      RING_DELAY_MS,
      withTiming(1, {
        duration: RING_DURATION_MS,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
      }),
    );

    const timer = setTimeout(() => {
      setCycleCompleted(true);
    }, HOLD_BEFORE_EXIT_MS);

    return () => {
      clearTimeout(timer);
      cancelAnimation(basketProgress);
      cancelAnimation(handleProgress);
      cancelAnimation(produceProgress);
      cancelAnimation(leafProgress);
      cancelAnimation(speed1Progress);
      cancelAnimation(speed2Progress);
      cancelAnimation(speed3Progress);
      cancelAnimation(lockPulse);
      cancelAnimation(ringProgress);
    };
  }, [
    basketProgress,
    handleProgress,
    leafProgress,
    lockPulse,
    produceProgress,
    reducedMotion,
    ringProgress,
    speed1Progress,
    speed2Progress,
    speed3Progress,
  ]);

  // Reveal the Arabic wordmark as soon as fonts are ready (aligned with lock-in timing)
  useEffect(() => {
    if (reducedMotion || !fontsReady || hasStartedWordmarkRef.current) return;
    hasStartedWordmarkRef.current = true;

    wordmarkOpacity.value = withDelay(
      950,
      withTiming(1, {
        duration: 480,
        easing: Easing.out(Easing.cubic),
      }),
    );

    wordmarkTranslateY.value = withDelay(
      950,
      withTiming(0, {
        duration: 520,
        easing: Easing.out(Easing.cubic),
      }),
    );

    return () => {
      cancelAnimation(wordmarkOpacity);
      cancelAnimation(wordmarkTranslateY);
    };
  }, [fontsReady, reducedMotion, wordmarkOpacity, wordmarkTranslateY]);

  // Phase 2: Exit transition once both app readiness and assembly cycle finish
  useEffect(() => {
    if (!isAppReady || !cycleCompleted || hasStartedExitRef.current) return;
    hasStartedExitRef.current = true;
    setIsExiting(true);

    const duration = reducedMotion ? 250 : EXIT_DURATION_MS;
    const easing = Easing.out(Easing.cubic);

    if (!reducedMotion) {
      if (exitMode === "zoom-out") {
        logoScale.value = withTiming(1.35, { duration, easing });
        logoOpacity.value = withTiming(0, { duration, easing });
      } else if (exitMode === "slide-up") {
        logoTranslateY.value = withTiming(-36, { duration, easing });
        logoScale.value = withTiming(0.95, { duration, easing });
        logoOpacity.value = withTiming(0, { duration, easing });
      } else {
        logoScale.value = withTiming(0.94, { duration, easing });
      }
    }

    overlayOpacity.value = withTiming(0, { duration, easing }, (finished) => {
      if (finished) {
        scheduleOnRN(finishOnce);
      }
    });

    // Failsafe unmount on JS thread so the invisible overlay can never block touches.
    const fallbackTimer = setTimeout(finishOnce, duration + 120);

    return () => {
      clearTimeout(fallbackTimer);
      cancelAnimation(overlayOpacity);
      cancelAnimation(logoScale);
      cancelAnimation(logoTranslateY);
      cancelAnimation(logoOpacity);
    };
  }, [
    cycleCompleted,
    exitMode,
    finishOnce,
    isAppReady,
    logoOpacity,
    logoScale,
    logoTranslateY,
    overlayOpacity,
    reducedMotion,
  ]);

  // Animated SVG props (UI thread via native Fabric SVG matrix)
  const basketAnimatedProps = useAnimatedProps(() => {
    const p = basketProgress.value;
    const ty = interpolate(p, [0, 1], [88, 0]);
    const rot = interpolate(p, [0, 1], [-10, 0]);
    const s = interpolate(p, [0, 1], [0.84, 1]);
    const opacity = interpolate(p, [0, 0.45, 1], [0, 1, 1], Extrapolation.CLAMP);
    return {
      matrix: buildPivotMatrix(256, 267, 0, ty, rot, s, s),
      opacity,
    };
  });

  const handleAnimatedProps = useAnimatedProps(() => {
    const p = handleProgress.value;
    const ty = interpolate(p, [0, 1], [-125, 0]);
    const rot = interpolate(p, [0, 1], [14, 0], Extrapolation.CLAMP);
    const opacity = interpolate(p, [0, 0.4, 1], [0, 1, 1], Extrapolation.CLAMP);
    return {
      matrix: buildPivotMatrix(256, 179, 0, ty, rot, 1, 1),
      opacity,
    };
  });

  const produceAnimatedProps = useAnimatedProps(() => {
    const p = produceProgress.value;
    const tx = interpolate(p, [0, 1], [-96, 0], Extrapolation.CLAMP);
    const ty = interpolate(p, [0, 1], [-108, 0]);
    const rot = interpolate(p, [0, 1], [-30, 0], Extrapolation.CLAMP);
    const s = interpolate(p, [0, 1], [0.62, 1]);
    const opacity = interpolate(p, [0, 0.38, 1], [0, 1, 1], Extrapolation.CLAMP);
    return {
      matrix: buildPivotMatrix(212, 165, tx, ty, rot, s, s),
      opacity,
    };
  });

  const leafAnimatedProps = useAnimatedProps(() => {
    const p = leafProgress.value;
    const tx = interpolate(p, [0, 1], [118, 0]);
    const ty = interpolate(p, [0, 1], [-102, 0]);
    const rot = interpolate(p, [0, 1], [38, 0]);
    const s = interpolate(p, [0, 1], [0.68, 1]);
    const opacity = interpolate(p, [0, 0.43, 1], [0, 1, 1], Extrapolation.CLAMP);
    return {
      matrix: buildPivotMatrix(348, 210, tx, ty, rot, s, s),
      opacity,
    };
  });

  const speed1AnimatedProps = useAnimatedProps(() => {
    const p = speed1Progress.value;
    const tx = interpolate(p, [0, 1], [-135, 0]);
    const opacity = interpolate(p, [0, 0.36, 1], [0, 1, 1], Extrapolation.CLAMP);
    return {
      matrix: buildPivotMatrix(155, 238, tx, 0, 0, 1, 1),
      opacity,
    };
  });

  const speed2AnimatedProps = useAnimatedProps(() => {
    const p = speed2Progress.value;
    const tx = interpolate(p, [0, 1], [-155, 0]);
    const opacity = interpolate(p, [0, 0.36, 1], [0, 1, 1], Extrapolation.CLAMP);
    return {
      matrix: buildPivotMatrix(195, 262, tx, 0, 0, 1, 1),
      opacity,
    };
  });

  const speed3AnimatedProps = useAnimatedProps(() => {
    const p = speed3Progress.value;
    const tx = interpolate(p, [0, 1], [-125, 0]);
    const opacity = interpolate(p, [0, 0.36, 1], [0, 1, 1], Extrapolation.CLAMP);
    return {
      matrix: buildPivotMatrix(172, 286, tx, 0, 0, 1, 1),
      opacity,
    };
  });

  const overlayAnimatedStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const logoWrapperAnimatedStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [
      { translateY: logoTranslateY.value },
      { scale: logoScale.value * lockPulse.value },
    ],
  }));

  const wordmarkAnimatedStyle = useAnimatedStyle(() => ({
    opacity: wordmarkOpacity.value,
    transform: [{ translateY: wordmarkTranslateY.value }],
  }));

  const ringAnimatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      ringProgress.value,
      [0, 0.15, 1],
      [0, 0.18, 0],
      Extrapolation.CLAMP,
    ),
    transform: [
      {
        scale: interpolate(ringProgress.value, [0, 1], [0.86, 1.38]),
      },
    ],
  }));

  return (
    <Animated.View
      onLayout={handleLayout}
      pointerEvents={isExiting ? "none" : "auto"}
      accessibilityLabel={APP_STRINGS.appName}
      accessibilityRole="image"
      style={[
        StyleSheet.absoluteFill,
        styles.overlay,
        { backgroundColor: colors.surface.default },
        overlayAnimatedStyle,
      ]}
    >
      <View style={styles.centerStage}>
        {/* Slow, gentle golden pulse ring when mark finishes assembling */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.pulseRing,
            {
              backgroundColor: colors.brand.secondarySoft,
              borderRadius: radius.full,
            },
            ringAnimatedStyle,
          ]}
        />

        {/* Assembling Brand Mark + Native Arabic Wordmark */}
        <Animated.View
          style={[
            styles.logoWrapper,
            { gap: spacing.xs },
            logoWrapperAnimatedStyle,
          ]}
        >
          <Svg
            width={168}
            height={122}
            viewBox="55 70 400 280"
            style={styles.svgOverflow}
          >
            <Defs>
              <Mask
                id="basketMask"
                x="-200"
                y="-200"
                width="900"
                height="900"
                maskUnits="userSpaceOnUse"
              >
                <Rect
                  x="-200"
                  y="-200"
                  width="900"
                  height="900"
                  fill={MASK_REVEAL}
                />
                <Path
                  d="M256 124c14 0 24 10 24 24v66c0 14-10 24-24 24s-24-10-24-24v-66c0-14 10-24 24-24z"
                  fill={MASK_CONCEAL}
                />
                <Path
                  d="M286 294c-10-32 4-76 38-98"
                  fill="none"
                  stroke={MASK_CONCEAL}
                  strokeWidth={14}
                  strokeLinecap="round"
                />
              </Mask>
              <Mask
                id="leafMask"
                x="-200"
                y="-200"
                width="900"
                height="900"
                maskUnits="userSpaceOnUse"
              >
                <Rect
                  x="-200"
                  y="-200"
                  width="900"
                  height="900"
                  fill={MASK_REVEAL}
                />
                <Path
                  d="M282 280c12-38 42-68 86-88"
                  fill="none"
                  stroke={MASK_CONCEAL}
                  strokeWidth={7}
                  strokeLinecap="round"
                />
              </Mask>
            </Defs>

            <G transform="translate(256 256) scale(1.18) translate(-252 -274)">
              {/* 1. Produce peeking from top-left */}
              <AnimatedG
                animatedProps={produceAnimatedProps}
                fill={colors.brand.secondarySoft}
              >
                <Path d="M180 184c-8-14-2-26 10-28 12-2 22 8 24 22l2 10h-32l-4-4z" />
                <Path d="M184 156l-10-12 8-4 8 12 4-14 8 2-4 14 10-8 4 6-14 10z" />
                <Path d="M222 188c0-12 8-20 18-18 6 1 10 6 12 12 2-6 8-10 14-8 8 2 10 10 8 18h-52z" />
              </AnimatedG>

              {/* 2. Crimson Market Basket Body */}
              <AnimatedG animatedProps={basketAnimatedProps}>
                <Path
                  d="M148 198h216c10 0 16 8 16 16 0 8-6 14-14 15l-24 84c-4 14-16 23-30 23H200c-14 0-26-9-30-23l-24-84c-8-1-14-7-14-15 0-8 6-16 16-16z"
                  fill={colors.brand.primary}
                  mask="url(#basketMask)"
                />
              </AnimatedG>

              {/* 3. Crimson Vertical Basket Handle */}
              <AnimatedG animatedProps={handleAnimatedProps}>
                <Rect
                  x={242}
                  y={130}
                  width={28}
                  height={98}
                  rx={14}
                  fill={colors.brand.primary}
                />
              </AnimatedG>

              {/* 4. Golden Speed Lines (staggered slide from left) */}
              <AnimatedG
                animatedProps={speed1AnimatedProps}
                fill={colors.brand.secondarySoft}
              >
                <Rect x={92} y={232} width={26} height={12} rx={6} />
                <Rect x={128} y={232} width={90} height={12} rx={6} />
              </AnimatedG>
              <AnimatedG
                animatedProps={speed2AnimatedProps}
                fill={colors.brand.secondarySoft}
              >
                <Rect x={148} y={256} width={94} height={12} rx={6} />
              </AnimatedG>
              <AnimatedG
                animatedProps={speed3AnimatedProps}
                fill={colors.brand.secondarySoft}
              >
                <Rect x={124} y={280} width={26} height={12} rx={6} />
                <Rect x={160} y={280} width={60} height={12} rx={6} />
              </AnimatedG>

              {/* 5. Golden Leaf gliding from top-right */}
              <AnimatedG animatedProps={leafAnimatedProps}>
                <Path
                  d="M286 286c-14-42 10-92 54-114 26-13 52-18 72-36 8 36 4 76-20 100-22 22-56 26-84 30-10 2-18 10-22 20z"
                  fill={colors.brand.secondarySoft}
                  mask="url(#leafMask)"
                />
              </AnimatedG>
            </G>
          </Svg>

          {/* Native Arabic Wordmark (reuses pre-loaded IBM Plex Sans Arabic bold) */}
          {fontsReady ? (
            <Animated.View
              style={[
                styles.wordmarkRow,
                { gap: spacing.xs },
                wordmarkAnimatedStyle,
              ]}
            >
              <ThemedText
                style={[
                  styles.wordmarkText,
                  { fontFamily: fontFamily.bold, color: colors.brand.primary },
                ]}
              >
                أطلب
              </ThemedText>
              <ThemedText
                style={[
                  styles.wordmarkText,
                  {
                    fontFamily: fontFamily.bold,
                    color: colors.brand.secondarySoft,
                  },
                ]}
              >
                إن
              </ThemedText>
            </Animated.View>
          ) : (
            <View style={styles.wordmarkPlaceholder} />
          )}
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    zIndex: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  centerStage: {
    alignItems: "center",
    justifyContent: "center",
  },
  pulseRing: {
    position: "absolute",
    width: 204,
    height: 204,
  },
  logoWrapper: {
    alignItems: "center",
    justifyContent: "center",
  },
  svgOverflow: {
    overflow: "visible",
  },
  wordmarkRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    direction: "rtl",
  },
  wordmarkPlaceholder: {
    height: 44,
  },
  wordmarkText: {
    fontSize: 32,
    lineHeight: 44,
    textAlign: "center",
  },
});
