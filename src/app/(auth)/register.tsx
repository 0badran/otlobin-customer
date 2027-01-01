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

import { BrandAvatar, BrandWordmark } from '@/components/ui/brand-logo';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { NoticeBanner } from '@/components/ui/notice-banner';
import { ResponsiveContainer } from '@/components/ui/responsive-container';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS } from '@/constants/strings';
import { useRegisterCustomer } from '@/hooks/fetch-hooks/use-auth-mutations';
import { useResponsive } from '@/hooks/use-responsive';
import { useTheme } from '@/hooks/use-theme';
import {
  completeRegistrationSchema,
  type CompleteRegistrationFormValues,
} from '@/schemas/forms';
import { useAppStore } from '@/stores/app-store';
import { showToast } from '@/stores/feedback-store';
import {
  clearPendingRegistration,
  getPendingRegistration,
} from '@/stores/pending-registration';
import { ApiClientError, applyApiFieldErrors, getArabicErrorMessage } from '@/utils/api-errors';
import { syncGuestCartAndNavigate } from '@/utils/sync-guest-cart';

export default function CompleteRegistrationScreen() {
  const { email: paramEmail = '', redirect } = useLocalSearchParams<{
    email?: string;
    redirect?: string;
  }>();
  const { replace } = useRouter();
  const { colors, fontFamily, radius, spacing } = useTheme();
  const { horizontalPadding } = useResponsive();
  const queryClient = useQueryClient();

  const guestCartItems = useAppStore((s) => s.guestCartItems);
  const clearGuestCart = useAppStore((s) => s.clearGuestCart);

  const [pending] = useState(() => getPendingRegistration());
  const verifiedEmail = pending?.email ?? paramEmail;
  const registrationToken = pending?.registrationToken ?? '';

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSyncingCart, setIsSyncingCart] = useState(false);

  const {
    mutateAsync: registerCustomer,
    isPending,
    error,
  } = useRegisterCustomer();

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CompleteRegistrationFormValues>({
    resolver: zodResolver(completeRegistrationSchema),
    defaultValues: { name: '', password: '', confirmPassword: '' },
  });

  useEffect(() => {
    if (!registrationToken || !verifiedEmail) {
      showToast({
        message: APP_STRINGS.auth.registrationSessionExpired,
        tone: 'warning',
      });
      replace({
        pathname: '/(auth)/login',
        params: {
          mode: 'otp',
          prefillEmail: verifiedEmail || undefined,
          redirect,
        },
      });
    }
  }, [redirect, registrationToken, replace, verifiedEmail]);

  const handleChangeEmail = () => {
    clearPendingRegistration();
    replace({
      pathname: '/(auth)/login',
      params: {
        mode: 'otp',
        prefillEmail: verifiedEmail || undefined,
        redirect,
      },
    });
  };

  const onSubmit = async (values: CompleteRegistrationFormValues) => {
    if (!registrationToken || !verifiedEmail) {
      handleChangeEmail();
      return;
    }

    try {
      await registerCustomer({
        email: verifiedEmail,
        name: values.name.trim(),
        password: values.password,
        registrationToken,
        deviceLabel: `${Platform.OS}-customer`,
      });
      clearPendingRegistration();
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
      applyApiFieldErrors(err, ['name', 'password'], setError);
      if (err instanceof ApiClientError) {
        if (err.code === 'INVALID_REGISTRATION_TOKEN') {
          clearPendingRegistration();
          showToast({
            message: getArabicErrorMessage(err, APP_STRINGS.auth.registrationSessionExpired),
            tone: 'warning',
          });
          replace({
            pathname: '/(auth)/login',
            params: { mode: 'otp', prefillEmail: verifiedEmail, redirect },
          });
          return;
        }
        if (err.code === 'EMAIL_TAKEN') {
          clearPendingRegistration();
          showToast({
            message: getArabicErrorMessage(err),
            tone: 'info',
          });
          replace({
            pathname: '/(auth)/login',
            params: { mode: 'password', prefillEmail: verifiedEmail, redirect },
          });
        }
      }
    }
  };

  const busy = isPending || isSyncingCart;

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <View style={[styles.topBar, { paddingHorizontal: spacing.lg, paddingTop: spacing.xs }]}>
          <Pressable
            onPress={handleChangeEmail}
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
            {APP_STRINGS.auth.completeRegisterTitle}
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
            <ResponsiveContainer variant="auth" style={{ gap: spacing.xl }}>
            <View style={[styles.brandBlock, { gap: spacing.sm }]}>
              <BrandAvatar size={76} />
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
                  gap: spacing.md,
                },
              ]}>
              <View style={{ gap: spacing.xs }}>
                <ThemedText variant="h2">
                  {APP_STRINGS.auth.completeRegisterTitle}
                </ThemedText>
                <ThemedText variant="caption" color="secondary">
                  {APP_STRINGS.auth.completeRegisterSubtitle}
                </ThemedText>
              </View>

              {/* Locked Verified Email */}
              <View style={{ gap: spacing.xs }}>
                <View style={styles.cardHeaderRow}>
                  <ThemedText variant="label">{APP_STRINGS.auth.emailLabel}</ThemedText>
                  <Pressable onPress={handleChangeEmail} hitSlop={8}>
                    <ThemedText variant="small" style={{ color: colors.brand.primary }}>
                      {APP_STRINGS.auth.changeEmailLink}
                    </ThemedText>
                  </Pressable>
                </View>
                <View
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: colors.surface.subtle,
                      borderColor: colors.border.default,
                      borderRadius: radius.md,
                      paddingHorizontal: spacing.md,
                      gap: spacing.sm,
                    },
                  ]}>
                  <Ionicons
                    name="checkmark-circle"
                    size={19}
                    color={colors.status.success}
                  />
                  <TextInput
                    value={verifiedEmail}
                    editable={false}
                    style={[
                      styles.ltrInput,
                      {
                        fontFamily: fontFamily.medium,
                        color: colors.text.secondary,
                      },
                    ]}
                  />
                </View>
              </View>

              {/* Name */}
              <View style={{ gap: spacing.xs }}>
                <ThemedText variant="label">
                  {APP_STRINGS.auth.nameLabel}
                  <ThemedText variant="label" color="danger">
                    {' *'}
                  </ThemedText>
                </ThemedText>
                <Controller
                  control={control}
                  name="name"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <View
                      style={[
                        styles.inputBox,
                        {
                          backgroundColor: colors.surface.sunken,
                          borderColor: errors.name
                            ? colors.status.danger
                            : colors.border.subtle,
                          borderRadius: radius.md,
                          paddingHorizontal: spacing.md,
                          gap: spacing.sm,
                        },
                      ]}>
                      <Ionicons
                        name="person-outline"
                        size={20}
                        color={colors.brand.primary}
                      />
                      <TextInput
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        placeholder={APP_STRINGS.auth.namePlaceholder}
                        placeholderTextColor={colors.text.muted}
                        maxLength={120}
                        returnKeyType="next"
                        style={[
                          styles.rtlInput,
                          {
                            fontFamily: fontFamily.medium,
                            color: colors.text.primary,
                          },
                        ]}
                      />
                    </View>
                  )}
                />
                {errors.name?.message ? (
                  <ThemedText variant="small" color="danger">
                    {errors.name.message}
                  </ThemedText>
                ) : null}
              </View>

              {/* Password */}
              <View style={{ gap: spacing.xs }}>
                <ThemedText variant="label">
                  {APP_STRINGS.auth.passwordLabel}
                  <ThemedText variant="label" color="danger">
                    {' *'}
                  </ThemedText>
                </ThemedText>
                <Controller
                  control={control}
                  name="password"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <View
                      style={[
                        styles.inputBox,
                        {
                          backgroundColor: colors.surface.sunken,
                          borderColor: errors.password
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
                        maxLength={100}
                        returnKeyType="next"
                        style={[
                          styles.ltrInput,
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
                {errors.password?.message ? (
                  <ThemedText variant="small" color="danger">
                    {errors.password.message}
                  </ThemedText>
                ) : null}
              </View>

              {/* Confirm Password (local check only, NOT sent to API) */}
              <View style={{ gap: spacing.xs }}>
                <ThemedText variant="label">
                  {APP_STRINGS.auth.confirmPasswordLabel}
                  <ThemedText variant="label" color="danger">
                    {' *'}
                  </ThemedText>
                </ThemedText>
                <Controller
                  control={control}
                  name="confirmPassword"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <View
                      style={[
                        styles.inputBox,
                        {
                          backgroundColor: colors.surface.sunken,
                          borderColor: errors.confirmPassword
                            ? colors.status.danger
                            : colors.border.subtle,
                          borderRadius: radius.md,
                          paddingHorizontal: spacing.md,
                          gap: spacing.sm,
                        },
                      ]}>
                      <Ionicons
                        name="shield-checkmark-outline"
                        size={20}
                        color={colors.brand.primary}
                      />
                      <TextInput
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        placeholder={APP_STRINGS.auth.confirmPasswordPlaceholder}
                        placeholderTextColor={colors.text.muted}
                        secureTextEntry={!showConfirmPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                        maxLength={100}
                        returnKeyType="done"
                        onSubmitEditing={() => void handleSubmit(onSubmit)()}
                        style={[
                          styles.ltrInput,
                          {
                            fontFamily: fontFamily.medium,
                            color: colors.text.primary,
                          },
                        ]}
                      />
                      <Pressable
                        hitSlop={8}
                        onPress={() => setShowConfirmPassword((prev) => !prev)}>
                        <Ionicons
                          name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                          size={20}
                          color={colors.text.muted}
                        />
                      </Pressable>
                    </View>
                  )}
                />
                {errors.confirmPassword?.message ? (
                  <ThemedText variant="small" color="danger">
                    {errors.confirmPassword.message}
                  </ThemedText>
                ) : null}
              </View>

              {error ? (
                <NoticeBanner
                  tone="danger"
                  message={getArabicErrorMessage(error)}
                />
              ) : null}

              <Button
                title={APP_STRINGS.auth.completeRegisterButton}
                loading={busy}
                disabled={busy}
                fullWidth
                size="lg"
                leftIcon={
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={20}
                    color={colors.brand.onPrimary}
                  />
                }
                onPress={() => void handleSubmit(onSubmit)()}
              />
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
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minHeight: 50,
    borderCurve: 'continuous',
  },
  ltrInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 12,
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  rtlInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 12,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
});
