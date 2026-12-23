import Ionicons from '@expo/vector-icons/Ionicons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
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
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS } from '@/constants/strings';
import { useSendOtp } from '@/hooks/fetch-hooks/use-auth-mutations';
import { useTheme } from '@/hooks/use-theme';
import { loginSchema, type LoginFormValues } from '@/schemas/forms';
import { showToast } from '@/stores/feedback-store';
import { getArabicErrorMessage } from '@/utils/api-errors';

export default function LoginScreen() {
  const { redirect } = useLocalSearchParams<{ redirect?: string }>();
  const { push, dismiss, canDismiss } = useRouter();
  const { colors, fontFamily, radius, spacing } = useTheme();
  const { mutateAsync: sendOtp, isPending, error } = useSendOtp();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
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
    } catch {
      // Handled via error state below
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

  const displayError = errors.email?.message ?? (error ? getArabicErrorMessage(error) : null);

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        {/* Subtle modal close button */}
        <View style={[styles.topBar, { paddingHorizontal: spacing.lg, paddingTop: spacing.xl }]}>
          <CloseButton onPress={handleClose} />
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: spacing.xxl },
            ]}
            keyboardShouldPersistTaps="handled">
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
                <ThemedText variant="h2">{APP_STRINGS.auth.loginTitle}</ThemedText>
                <ThemedText variant="caption" color="secondary">
                  {APP_STRINGS.auth.loginSubtitle}
                </ThemedText>
              </View>

              <View style={{ gap: spacing.xs }}>
                <ThemedText variant="label">{APP_STRINGS.auth.emailLabel}</ThemedText>
                <Controller
                  control={control}
                  name="email"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <View
                      style={[
                        styles.inputBox,
                        {
                          backgroundColor: colors.surface.sunken,
                          borderColor: displayError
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
                        onSubmitEditing={() => void handleSubmit(onSubmit)()}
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
                {displayError ? (
                  <ThemedText variant="small" color="danger">
                    {displayError}
                  </ThemedText>
                ) : null}
              </View>

              <Button
                title={APP_STRINGS.auth.sendOtp}
                loading={isPending}
                fullWidth
                size="lg"
                rightIcon={
                  <Ionicons
                    name="arrow-back"
                    size={18}
                    color={colors.brand.onPrimary}
                  />
                }
                onPress={() => void handleSubmit(onSubmit)()}
              />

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
