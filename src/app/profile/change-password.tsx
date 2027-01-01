import Ionicons from '@expo/vector-icons/Ionicons';
import { zodResolver } from '@hookform/resolvers/zod';
import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormTextField } from '@/components/ui/form-text-field';
import { NoticeBanner } from '@/components/ui/notice-banner';
import { ResponsiveContainer } from '@/components/ui/responsive-container';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS } from '@/constants/strings';
import {
  useCustomerMe,
  useUpdatePassword,
} from '@/hooks/fetch-hooks/use-customer';
import { useResponsive } from '@/hooks/use-responsive';
import { useTheme } from '@/hooks/use-theme';
import {
  changePasswordSchema,
  setPasswordSchema,
  type ChangePasswordFormValues,
  type SetPasswordFormValues,
} from '@/schemas/forms';
import { showToast } from '@/stores/feedback-store';
import { applyApiFieldErrors, getArabicErrorMessage } from '@/utils/api-errors';

function PasswordToggleIcon({
  visible,
  onPress,
}: {
  visible: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable hitSlop={8} onPress={onPress}>
      <Ionicons
        name={visible ? 'eye-off-outline' : 'eye-outline'}
        size={20}
        color={colors.text.muted}
      />
    </Pressable>
  );
}

function ChangePasswordForm({ onSuccess }: { onSuccess: () => void }) {
  const { spacing } = useTheme();
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const { mutateAsync: updatePassword, isPending, error } = useUpdatePassword();

  const { control, handleSubmit, setError } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const onSubmit = async (values: ChangePasswordFormValues) => {
    try {
      const res = await updatePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      showToast({
        message: res.message || APP_STRINGS.profile.passwordUpdatedSuccess,
        tone: 'success',
      });
      onSuccess();
    } catch (err) {
      applyApiFieldErrors(err, ['currentPassword', 'newPassword'], setError);
    }
  };

  return (
    <Card elevated style={{ gap: spacing.md }}>
      <FormTextField
        control={control}
        name="currentPassword"
        label={APP_STRINGS.profile.currentPasswordLabel}
        placeholder={APP_STRINGS.profile.currentPasswordPlaceholder}
        required
        secureTextEntry={!showCurrent}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={100}
        style={styles.passwordInput}
        rightSlot={
          <PasswordToggleIcon
            visible={showCurrent}
            onPress={() => setShowCurrent((prev) => !prev)}
          />
        }
      />

      <FormTextField
        control={control}
        name="newPassword"
        label={APP_STRINGS.profile.newPasswordLabel}
        placeholder={APP_STRINGS.profile.newPasswordPlaceholder}
        required
        secureTextEntry={!showNew}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={100}
        style={styles.passwordInput}
        rightSlot={
          <PasswordToggleIcon
            visible={showNew}
            onPress={() => setShowNew((prev) => !prev)}
          />
        }
      />

      <FormTextField
        control={control}
        name="confirmPassword"
        label={APP_STRINGS.profile.confirmNewPasswordLabel}
        placeholder={APP_STRINGS.profile.confirmNewPasswordPlaceholder}
        required
        secureTextEntry={!showConfirm}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={100}
        style={styles.passwordInput}
        rightSlot={
          <PasswordToggleIcon
            visible={showConfirm}
            onPress={() => setShowConfirm((prev) => !prev)}
          />
        }
      />

      {error ? (
        <NoticeBanner tone="danger" message={getArabicErrorMessage(error)} />
      ) : null}

      <Button
        title={APP_STRINGS.common.save}
        loading={isPending}
        disabled={isPending}
        fullWidth
        size="lg"
        onPress={() => void handleSubmit(onSubmit)()}
      />
    </Card>
  );
}

function SetPasswordForm({ onSuccess }: { onSuccess: () => void }) {
  const { spacing } = useTheme();
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const { mutateAsync: updatePassword, isPending, error } = useUpdatePassword();

  const { control, handleSubmit, setError } = useForm<SetPasswordFormValues>({
    resolver: zodResolver(setPasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  const onSubmit = async (values: SetPasswordFormValues) => {
    try {
      const res = await updatePassword({ newPassword: values.newPassword });
      showToast({
        message: res.message || APP_STRINGS.profile.passwordSetSuccess,
        tone: 'success',
      });
      onSuccess();
    } catch (err) {
      applyApiFieldErrors(err, ['newPassword'], setError);
    }
  };

  return (
    <Card elevated style={{ gap: spacing.md }}>
      <FormTextField
        control={control}
        name="newPassword"
        label={APP_STRINGS.profile.newPasswordLabel}
        placeholder={APP_STRINGS.profile.newPasswordPlaceholder}
        required
        secureTextEntry={!showNew}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={100}
        style={styles.passwordInput}
        rightSlot={
          <PasswordToggleIcon
            visible={showNew}
            onPress={() => setShowNew((prev) => !prev)}
          />
        }
      />

      <FormTextField
        control={control}
        name="confirmPassword"
        label={APP_STRINGS.profile.confirmNewPasswordLabel}
        placeholder={APP_STRINGS.profile.confirmNewPasswordPlaceholder}
        required
        secureTextEntry={!showConfirm}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={100}
        style={styles.passwordInput}
        rightSlot={
          <PasswordToggleIcon
            visible={showConfirm}
            onPress={() => setShowConfirm((prev) => !prev)}
          />
        }
      />

      {error ? (
        <NoticeBanner tone="danger" message={getArabicErrorMessage(error)} />
      ) : null}

      <Button
        title={APP_STRINGS.common.save}
        loading={isPending}
        disabled={isPending}
        fullWidth
        size="lg"
        onPress={() => void handleSubmit(onSubmit)()}
      />
    </Card>
  );
}

export default function ChangePasswordScreen() {
  const { back } = useRouter();
  const { spacing } = useTheme();
  const { horizontalPadding } = useResponsive();
  const { data, isLoading, error, refetch } = useCustomerMe();

  const hasPassword = data?.customer.hasPassword ?? false;
  const screenTitle = hasPassword
    ? APP_STRINGS.profile.changePassword
    : APP_STRINGS.profile.setPassword;

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen options={{ title: screenTitle }} />
      {isLoading ? (
        <LoadingState />
      ) : error || !data ? (
        <ErrorState message={getArabicErrorMessage(error)} onRetry={refetch} />
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: horizontalPadding,
              paddingVertical: spacing.lg,
            }}
            keyboardShouldPersistTaps="handled">
            <ResponsiveContainer variant="form" style={{ gap: spacing.lg }}>
              {hasPassword ? (
                <ChangePasswordForm onSuccess={back} />
              ) : (
                <SetPasswordForm onSuccess={back} />
              )}
            </ResponsiveContainer>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  passwordInput: {
    textAlign: 'left',
    writingDirection: 'ltr',
  },
});
