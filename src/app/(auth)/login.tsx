import Ionicons from '@expo/vector-icons/Ionicons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { BrandAvatar, BrandWordmark } from '@/components/ui/brand-logo';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CloseButton } from '@/components/ui/close-button';
import { ResponsiveContainer } from '@/components/ui/responsive-container';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS } from '@/constants/strings';
import { useCustomerLogin, useSendOtp } from '@/hooks/fetch-hooks/use-auth-mutations';
import { useResponsive } from '@/hooks/use-responsive';
import { useTheme } from '@/hooks/use-theme';
import {
  loginSchema,
  passwordLoginSchema,
  type LoginFormValues,
  type PasswordLoginFormValues,
} from '@/schemas/forms';
import { useAppStore } from '@/stores/app-store';
import { showToast } from '@/stores/feedback-store';
import { ApiClientError, applyApiFieldErrors, getArabicErrorMessage } from '@/utils/api-errors';
import { syncGuestCartAndNavigate } from '@/utils/sync-guest-cart';

type AuthMode = 'password' | 'otp';

export default function LoginScreen() {
  const { redirect, prefillEmail, mode: initialMode } = useLocalSearchParams<{
    redirect?: string;
    prefillEmail?: string;
    mode?: string;
  }>();
  const { push, replace, dismiss, canDismiss } = useRouter();
  const { colors, fontFamily, radius, spacing } = useTheme();
  const { horizontalPadding } = useResponsive();
  const queryClient = useQueryClient();

  const guestCartItems = useAppStore((s) => s.guestCartItems);
  const clearGuestCart = useAppStore((s) => s.clearGuestCart);

  const [mode, setMode] = useState<AuthMode>(
    initialMode === 'otp' ? 'otp' : 'password'
  );
  const [showPassword, setShowPassword] = useState(false);
  const [isSyncingCart, setIsSyncingCart] = useState(false);

  const {
    mutateAsync: loginWithPassword,
    isPending: isLoggingIn,
    error: loginError,
    reset: resetLoginError,
  } = useCustomerLogin();
  const {
    mutateAsync: sendOtp,
    isPending: isSendingOtp,
    error: sendOtpError,
    reset: resetSendOtpError,
  } = useSendOtp();

  const passwordForm = useForm<PasswordLoginFormValues>({
    resolver: zodResolver(passwordLoginSchema),
    defaultValues: { email: prefillEmail ?? '', password: '' },
  });

  const otpForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: prefillEmail ?? '' },
  });

  useEffect(() => {
    if (prefillEmail) {
      passwordForm.setValue('email', prefillEmail);
      otpForm.setValue('email', prefillEmail);
    }
  }, [otpForm, passwordForm, prefillEmail]);

  const switchMode = (nextMode: AuthMode) => {
    if (nextMode === mode) return;
    if (nextMode === 'otp') {
      const currentEmail = passwordForm.getValues('email');
      if (currentEmail) otpForm.setValue('email', currentEmail);
      resetSendOtpError();
    } else {
      const currentEmail = otpForm.getValues('email');
      if (currentEmail) passwordForm.setValue('email', currentEmail);
      resetLoginError();
    }
    setMode(nextMode);
  };

  const onPasswordSubmit = async (values: PasswordLoginFormValues) => {
    try {
      await loginWithPassword({
        email: values.email,
        password: values.password,
        deviceLabel: `${Platform.OS}-customer`,
      });
      setIsSyncingCart(true);
      await syncGuestCartAndNavigate({
        guestCartItems,
        clearGuestCart,
        queryClient,
        redirect,
        replace,
      });
    } catch (err) {
      setIsSyncingCart(false);
      applyApiFieldErrors(err, ['email', 'password'], passwordForm.setError);
    }
  };

  const onOtpSubmit = async (values: LoginFormValues) => {
    try {
      const res = await sendOtp({ email: values.email });
      push({
        pathname: '/(auth)/otp',
        params: {
          email: values.email,
          expiresInSeconds: String(res.expiresInSeconds),
          redirect,
        },
      });
    } catch (err) {
      applyApiFieldErrors(err, ['email'], otpForm.setError);
    }
  };

  const handleSocialPlaceholder = () => {
    showToast({ message: APP_STRINGS.auth.socialSignInComingSoon, tone: 'info' });
  };

  const handleClose = () => {
    if (canDismiss()) {
      dismiss();
    } else {
      push('/(tabs)');
    }
  };

  const isInvalidCredentials =
    loginError instanceof ApiClientError && loginError.code === 'INVALID_CREDENTIALS';

  const passwordDisplayError =
    passwordForm.formState.errors.password?.message ??
    (loginError ? getArabicErrorMessage(loginError) : null);

  const emailPasswordError = passwordForm.formState.errors.email?.message ?? null;

  const otpDisplayError =
    otpForm.formState.errors.email?.message ??
    (sendOtpError ? getArabicErrorMessage(sendOtpError) : null);

  const busy = isLoggingIn || isSyncingCart || isSendingOtp;

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <View style={[styles.topBar, { paddingHorizontal: spacing.lg, paddingTop: spacing.xl }]}>
          <CloseButton onPress={handleClose} />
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
            <ResponsiveContainer variant="auth" style={{ gap: spacing.xl }}>
            {/* Centered Brand Identity */}
            <View style={[styles.brandBlock, { gap: spacing.sm }]}>
              <BrandAvatar size={84} />
              <BrandWordmark />
            </View>

            {/* Login Card */}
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
                <ThemedText variant="h2">
                  {mode === 'password'
                    ? APP_STRINGS.auth.loginTitle
                    : APP_STRINGS.auth.signupTitle}
                </ThemedText>
                <ThemedText variant="caption" color="secondary">
                  {mode === 'password'
                    ? APP_STRINGS.auth.loginSubtitle
                    : APP_STRINGS.auth.signupSubtitle}
                </ThemedText>
              </View>

              {/* Mode Switcher */}
              <View
                style={[
                  styles.modeSwitch,
                  {
                    backgroundColor: colors.surface.sunken,
                    borderRadius: radius.full,
                    padding: spacing.xxs,
                  },
                ]}>
                {(['password', 'otp'] as const).map((item) => {
                  const active = mode === item;
                  return (
                    <Pressable
                      key={item}
                      onPress={() => switchMode(item)}
                      style={[
                        styles.modeTab,
                        {
                          backgroundColor: active
                            ? colors.surface.raised
                            : 'transparent',
                          borderRadius: radius.full,
                          paddingVertical: spacing.sm,
                        },
                      ]}>
                      <ThemedText
                        variant="small"
                        color={active ? 'primary' : 'secondary'}>
                        {item === 'password'
                          ? APP_STRINGS.auth.passwordTab
                          : APP_STRINGS.auth.otpTab}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>

              {mode === 'password' ? (
                <View style={{ gap: spacing.md }}>
                  {/* Email */}
                  <View style={{ gap: spacing.xs }}>
                    <ThemedText variant="label">{APP_STRINGS.auth.emailLabel}</ThemedText>
                    <Controller
                      control={passwordForm.control}
                      name="email"
                      render={({ field: { value, onChange, onBlur } }) => (
                        <View
                          style={[
                            styles.inputBox,
                            {
                              backgroundColor: colors.surface.sunken,
                              borderColor: emailPasswordError
                                ? colors.status.danger
                                : colors.border.subtle,
                              borderRadius: radius.md,
                              paddingHorizontal: spacing.md,
                              gap: spacing.sm,
                            },
                          ]}>
                          <Ionicons
                            name="mail-outline"
                            size={20}
                            color={colors.brand.primary}
                          />
                          <TextInput
                            value={value}
                            onChangeText={onChange}
                            onBlur={onBlur}
                            placeholder={APP_STRINGS.auth.emailPlaceholder}
                            placeholderTextColor={colors.text.muted}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoCorrect={false}
                            returnKeyType="next"
                            style={[
                              styles.input,
                              {
                                fontFamily: fontFamily.medium,
                                color: colors.text.primary,
                              },
                            ]}
                          />
                        </View>
                      )}
                    />
                    {emailPasswordError ? (
                      <ThemedText variant="small" color="danger">
                        {emailPasswordError}
                      </ThemedText>
                    ) : null}
                  </View>

                  {/* Password */}
                  <View style={{ gap: spacing.xs }}>
                    <ThemedText variant="label">{APP_STRINGS.auth.passwordLabel}</ThemedText>
                    <Controller
                      control={passwordForm.control}
                      name="password"
                      render={({ field: { value, onChange, onBlur } }) => (
                        <View
                          style={[
                            styles.inputBox,
                            {
                              backgroundColor: colors.surface.sunken,
                              borderColor: passwordDisplayError
                                ? colors.status.danger
                                : colors.border.subtle,
                              borderRadius: radius.md,
                              paddingHorizontal: spacing.md,
                              gap: spacing.sm,
                            },
                          ]}>
                          <Ionicons
                            name="lock-closed-outline"
                            size={20}
                            color={colors.brand.primary}
                          />
                          <TextInput
                            value={value}
                            onChangeText={onChange}
                            onBlur={onBlur}
                            placeholder={APP_STRINGS.auth.passwordPlaceholder}
                            placeholderTextColor={colors.text.muted}
                            secureTextEntry={!showPassword}
                            autoCapitalize="none"
                            autoCorrect={false}
                            returnKeyType="done"
                            onSubmitEditing={() =>
                              void passwordForm.handleSubmit(onPasswordSubmit)()
                            }
                            style={[
                              styles.input,
                              {
                                fontFamily: fontFamily.medium,
                                color: colors.text.primary,
                              },
                            ]}
                          />
                          <Pressable
                            hitSlop={8}
                            onPress={() => setShowPassword((prev) => !prev)}>
                            <Ionicons
                              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                              size={20}
                              color={colors.text.muted}
                            />
                          </Pressable>
                        </View>
                      )}
                    />
                    {passwordDisplayError ? (
                      <ThemedText variant="small" color="danger">
                        {passwordDisplayError}
                      </ThemedText>
                    ) : null}
                    {isInvalidCredentials ? (
                      <Pressable onPress={() => switchMode('otp')} hitSlop={4}>
                        <ThemedText variant="small" color="muted">
                          {APP_STRINGS.auth.invalidCredentialsHint}
                        </ThemedText>
                      </Pressable>
                    ) : null}
                  </View>

                  <Button
                    title={APP_STRINGS.auth.loginButton}
                    loading={isLoggingIn || isSyncingCart}
                    disabled={busy}
                    fullWidth
                    size="lg"
                    rightIcon={
                      <Ionicons
                        name="arrow-back"
                        size={18}
                        color={colors.brand.onPrimary}
                      />
                    }
                    onPress={() => void passwordForm.handleSubmit(onPasswordSubmit)()}
                  />

                  <Button
                    title={APP_STRINGS.auth.loginWithOtpButton}
                    variant="outline"
                    size="md"
                    fullWidth
                    disabled={busy}
                    onPress={() => switchMode('otp')}
                  />

                  <View style={[styles.switchPromptRow, { gap: spacing.xs }]}>
                    <ThemedText variant="small" color="muted">
                      {APP_STRINGS.auth.noAccountPrompt}
                    </ThemedText>
                    <Pressable onPress={() => switchMode('otp')} hitSlop={8}>
                      <ThemedText
                        variant="small"
                        style={{ color: colors.brand.primary }}>
                        {APP_STRINGS.auth.createAccountLink}
                      </ThemedText>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <View style={{ gap: spacing.md }}>
                  <View style={{ gap: spacing.xs }}>
                    <ThemedText variant="label">{APP_STRINGS.auth.emailLabel}</ThemedText>
                    <Controller
                      control={otpForm.control}
                      name="email"
                      render={({ field: { value, onChange, onBlur } }) => (
                        <View
                          style={[
                            styles.inputBox,
                            {
                              backgroundColor: colors.surface.sunken,
                              borderColor: otpDisplayError
                                ? colors.status.danger
                                : colors.border.subtle,
                              borderRadius: radius.md,
                              paddingHorizontal: spacing.md,
                              gap: spacing.sm,
                            },
                          ]}>
                          <Ionicons
                            name="mail-outline"
                            size={20}
                            color={colors.brand.primary}
                          />
                          <TextInput
                            value={value}
                            onChangeText={onChange}
                            onBlur={onBlur}
                            placeholder={APP_STRINGS.auth.emailPlaceholder}
                            placeholderTextColor={colors.text.muted}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoCorrect={false}
                            returnKeyType="done"
                            onSubmitEditing={() =>
                              void otpForm.handleSubmit(onOtpSubmit)()
                            }
                            style={[
                              styles.input,
                              {
                                fontFamily: fontFamily.medium,
                                color: colors.text.primary,
                              },
                            ]}
                          />
                        </View>
                      )}
                    />
                    {otpDisplayError ? (
                      <ThemedText variant="small" color="danger">
                        {otpDisplayError}
                      </ThemedText>
                    ) : null}
                  </View>

                  <Button
                    title={APP_STRINGS.auth.sendOtp}
                    loading={isSendingOtp}
                    disabled={busy}
                    fullWidth
                    size="lg"
                    rightIcon={
                      <Ionicons
                        name="arrow-back"
                        size={18}
                        color={colors.brand.onPrimary}
                      />
                    }
                    onPress={() => void otpForm.handleSubmit(onOtpSubmit)()}
                  />

                  <View style={[styles.switchPromptRow, { gap: spacing.xs }]}>
                    <ThemedText variant="small" color="muted">
                      {APP_STRINGS.auth.haveAccountPrompt}
                    </ThemedText>
                    <Pressable onPress={() => switchMode('password')} hitSlop={8}>
                      <ThemedText
                        variant="small"
                        style={{ color: colors.brand.primary }}>
                        {APP_STRINGS.auth.backToLoginLink}
                      </ThemedText>
                    </Pressable>
                  </View>
                </View>
              )}

              <View style={[styles.dividerRow, { gap: spacing.sm }]}>
                <View style={[styles.dividerLine, { backgroundColor: colors.border.subtle }]} />
                <ThemedText variant="small" color="muted">
                  {APP_STRINGS.auth.orDivider}
                </ThemedText>
                <View style={[styles.dividerLine, { backgroundColor: colors.border.subtle }]} />
              </View>

              <View style={{ gap: spacing.sm }}>
                <Pressable
                  onPress={handleSocialPlaceholder}
                  style={({ pressed }) => [
                    styles.socialBtn,
                    {
                      backgroundColor: pressed
                        ? colors.border.default
                        : colors.surface.sunken,
                      borderColor: colors.border.subtle,
                      borderRadius: radius.full,
                      gap: spacing.sm,
                    },
                  ]}>
                  <ThemedText variant="label" color="primary">
                    {APP_STRINGS.auth.continueWithGoogle}
                  </ThemedText>
                  <Svg width={18} height={18} viewBox="0 0 24 24">
                    <Path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <Path
                      fill="#34A853"
                      d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                    />
                    <Path
                      fill="#FBBC05"
                      d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
                    />
                    <Path
                      fill="#EA4335"
                      d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </Svg>
                </Pressable>

                {Platform.OS === 'ios' ? (
                  <Pressable
                    onPress={handleSocialPlaceholder}
                    style={({ pressed }) => [
                      styles.socialBtn,
                      {
                        backgroundColor: colors.surface.inverse,
                        borderColor: colors.surface.inverse,
                        borderRadius: radius.full,
                        opacity: pressed ? 0.85 : 1,
                        gap: spacing.sm,
                      },
                    ]}>
                    <ThemedText variant="label" color="inverse">
                      {APP_STRINGS.auth.continueWithApple}
                    </ThemedText>
                    <Ionicons name="logo-apple" size={19} color={colors.text.inverse} />
                  </Pressable>
                ) : null}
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
    justifyContent: 'flex-start',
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
  modeSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modeTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minHeight: 50,
    borderCurve: 'continuous',
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 12,
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  switchPromptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  socialBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderWidth: 1,
    borderCurve: 'continuous',
  },
});
