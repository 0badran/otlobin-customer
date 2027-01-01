import Ionicons from '@expo/vector-icons/Ionicons';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandAvatar, BrandWordmark } from '@/components/ui/brand-logo';
import { Card } from '@/components/ui/card';
import { ResponsiveContainer } from '@/components/ui/responsive-container';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS } from '@/constants/strings';
import { useSendOtp, useVerifyOtp } from '@/hooks/fetch-hooks/use-auth-mutations';
import { useResponsive } from '@/hooks/use-responsive';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/stores/app-store';
import {
  clearPendingRegistration,
  setPendingRegistration,
} from '@/stores/pending-registration';
import { showToast } from '@/stores/feedback-store';
import { getArabicErrorMessage } from '@/utils/api-errors';
import { normalizeDigits } from '@/utils/digits';
import { syncGuestCartAndNavigate } from '@/utils/sync-guest-cart';

const OTP_LENGTH = 6;
const OTP_INDICES = [0, 1, 2, 3, 4, 5] as const;

function formatCountdown(seconds: number): string {
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function OtpScreen() {
  const { email = '', expiresInSeconds, redirect } = useLocalSearchParams<{
    email: string;
    expiresInSeconds?: string;
    redirect?: string;
  }>();
  const { back, replace } = useRouter();
  const { colors, fontFamily, radius, spacing } = useTheme();
  const { horizontalPadding } = useResponsive();
  const queryClient = useQueryClient();

  const guestCartItems = useAppStore((s) => s.guestCartItems);
  const clearGuestCart = useAppStore((s) => s.clearGuestCart);

  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [code, setCode] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [isSyncingCart, setIsSyncingCart] = useState(false);
  const [cooldown, setCooldown] = useState(() => {
    const parsed = Number(expiresInSeconds);
    return Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 60) : 60;
  });

  const { mutateAsync: verifyOtp, isPending, error } = useVerifyOtp();
  const { mutateAsync: resendOtp, isPending: isResending } = useSendOtp();

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleBack = () => {
    clearPendingRegistration();
    back();
  };

  const handleCodeChange = (raw: string) => {
    const digitsOnly = normalizeDigits(raw).replace(/\D/g, '').slice(0, OTP_LENGTH);
    setCode(digitsOnly);
    if (localError) setLocalError(null);
  };

  const handleSubmit = async () => {
    if (code.length !== OTP_LENGTH) {
      setLocalError(APP_STRINGS.auth.invalidOtp);
      return;
    }

    try {
      const res = await verifyOtp({
        email,
        code,
        deviceLabel: `${Platform.OS}-customer`,
      });

      if ('registrationToken' in res) {
        setPendingRegistration({
          email: res.email,
          registrationToken: res.registrationToken,
        });
        replace({
          pathname: '/(auth)/register',
          params: { email: res.email, redirect },
        });
        return;
      }

      clearPendingRegistration();
      setIsSyncingCart(true);
      await syncGuestCartAndNavigate({
        guestCartItems,
        clearGuestCart,
        queryClient,
        redirect,
        replace,
      });
    } catch {
      setIsSyncingCart(false);
    }
  };

  const handleResend = async () => {
    if (!email || cooldown > 0 || isResending) return;
    try {
      const res = await resendOtp({ email });
      setCooldown(60);
      if (res.message) {
        showToast({ message: res.message, tone: 'success' });
      }
    } catch (err) {
      showToast({ message: getArabicErrorMessage(err), tone: 'danger' });
    }
  };

  const displayError = localError ?? (error ? getArabicErrorMessage(error) : null);
  const busy = isPending || isSyncingCart;

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <View style={[styles.topBar, { paddingHorizontal: spacing.lg, paddingTop: spacing.xs }]}>
          <Pressable
            onPress={handleBack}
            hitSlop={8}
            style={[
              styles.iconCircle,
              {
                backgroundColor: colors.surface.sunken,
                borderRadius: radius.full,
              },
            ]}>
            <Ionicons name="arrow-forward" size={20} color={colors.text.primary} />
          </Pressable>

          <ThemedText variant="small" color="muted">
            {APP_STRINGS.auth.step2Of2}
          </ThemedText>
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              { paddingHorizontal: horizontalPadding, paddingBottom: spacing.xl },
            ]}
            keyboardShouldPersistTaps="handled">
            <ResponsiveContainer variant="auth" style={{ gap: spacing.xxl }}>
            <View style={[styles.brandBlock, { gap: spacing.sm }]}>
              <BrandAvatar size={84} />
              <BrandWordmark />
            </View>

            <Card
              elevated
              padding="lg"
              style={[
                styles.card,
                {
                  borderRadius: radius.xl,
                  borderColor: colors.border.subtle,
                  gap: spacing.lg,
                },
              ]}>
              <View style={{ gap: spacing.xs }}>
                <View style={styles.cardHeaderRow}>
                  <ThemedText variant="h2">{APP_STRINGS.auth.otpTitle}</ThemedText>
                  <Pressable onPress={handleBack} hitSlop={8}>
                    <ThemedText variant="label" style={{ color: colors.brand.primary }}>
                      {APP_STRINGS.auth.changeEmailLink}
                    </ThemedText>
                  </Pressable>
                </View>

                <ThemedText variant="caption" color="secondary">
                  {APP_STRINGS.auth.otpSubtitle}
                </ThemedText>
                <ThemedText variant="caption" style={styles.emailText}>
                  {email}
                </ThemedText>
              </View>

              <Pressable
                onPress={() => inputRef.current?.focus()}
                style={[styles.otpWrapper, { gap: spacing.sm }]}>
                <TextInput
                  ref={inputRef}
                  value={code}
                  onChangeText={handleCodeChange}
                  keyboardType="number-pad"
                  textContentType="oneTimeCode"
                  autoComplete="sms-otp"
                  maxLength={OTP_LENGTH}
                  autoFocus
                  caretHidden
                  style={styles.hiddenInput}
                />

                {OTP_INDICES.map((index) => {
                  const char = code[index] ?? '';
                  const isFocused = index === code.length && code.length < OTP_LENGTH;
                  return (
                    <View
                      key={index}
                      style={[
                        styles.otpBox,
                        {
                          backgroundColor: colors.surface.sunken,
                          borderColor: displayError
                            ? colors.status.danger
                            : isFocused
                              ? colors.brand.primary
                              : colors.border.subtle,
                          borderRadius: radius.md,
                        },
                      ]}>
                      <ThemedText
                        style={[
                          styles.otpDigit,
                          { fontFamily: fontFamily.bold, color: colors.text.primary },
                        ]}>
                        {char}
                      </ThemedText>
                    </View>
                  );
                })}
              </Pressable>

              {displayError ? (
                <ThemedText variant="small" color="danger">
                  {displayError}
                </ThemedText>
              ) : null}

              <Pressable
                disabled={busy}
                onPress={() => void handleSubmit()}
                style={({ pressed }) => [
                  styles.primaryPillBtn,
                  {
                    backgroundColor: pressed
                      ? colors.brand.primaryPressed
                      : colors.brand.primary,
                    borderRadius: radius.full,
                    opacity: busy ? 0.65 : 1,
                    gap: spacing.sm,
                  },
                ]}>
                {busy ? (
                  <ActivityIndicator size="small" color={colors.brand.onPrimary} />
                ) : (
                  <>
                    <ThemedText variant="label" color="onPrimary">
                      {APP_STRINGS.auth.verifyAndContinue}
                    </ThemedText>
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={19}
                      color={colors.brand.onPrimary}
                    />
                  </>
                )}
              </Pressable>

              <View style={{ gap: spacing.xxs }}>
                <View style={styles.resendRow}>
                  <ThemedText variant="small" color="muted">
                    {APP_STRINGS.auth.didntReceiveCode}
                  </ThemedText>
                  <Pressable
                    disabled={cooldown > 0 || isResending}
                    onPress={handleResend}
                    hitSlop={8}>
                    <ThemedText
                      variant="small"
                      style={{
                        color: colors.brand.primary,
                        opacity: cooldown > 0 || isResending ? 0.75 : 1,
                      }}>
                      {cooldown > 0
                        ? `${APP_STRINGS.auth.resendIn} (${formatCountdown(cooldown)})`
                        : APP_STRINGS.auth.resendOtp}
                    </ThemedText>
                  </Pressable>
                </View>
                <ThemedText variant="small" color="muted">
                  {APP_STRINGS.auth.resendInvalidatesHint}
                </ThemedText>
              </View>
            </Card>
            </ResponsiveContainer>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconCircle: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  brandBlock: {
    alignItems: 'center',
  },
  card: {
    borderWidth: 1,
    borderCurve: 'continuous',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emailText: {
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  otpWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    direction: 'ltr',
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    width: 1,
    height: 1,
  },
  otpBox: {
    flex: 1,
    height: 52,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
  otpDigit: {
    fontSize: 20,
    lineHeight: 28,
    textAlign: 'center',
    writingDirection: 'ltr',
  },
  primaryPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderCurve: 'continuous',
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
