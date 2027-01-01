import { zodResolver } from "@hookform/resolvers/zod";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ScrollView, StyleSheet } from "react-native";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormTextField } from "@/components/ui/form-text-field";
import { ResponsiveContainer } from "@/components/ui/responsive-container";
import { ThemedText } from "@/components/ui/themed-text";
import { ThemedView } from "@/components/ui/themed-view";
import { APP_STRINGS } from "@/constants/strings";
import {
  useRequestEmailChange,
  useVerifyEmailChange,
} from "@/hooks/fetch-hooks/use-customer";
import { useResponsive } from "@/hooks/use-responsive";
import { useTheme } from "@/hooks/use-theme";
import {
  changeEmailRequestSchema,
  changeEmailVerifySchema,
  type ChangeEmailRequestValues,
  type ChangeEmailVerifyValues,
} from "@/schemas/forms";
import { showToast } from "@/stores/feedback-store";
import { applyApiFieldErrors, getArabicErrorMessage } from "@/utils/api-errors";

export default function ChangeEmailScreen() {
  const { back } = useRouter();
  const { spacing } = useTheme();
  const { horizontalPadding } = useResponsive();

  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  const { control: reqControl, handleSubmit: handleReqSubmit, setError: setReqError } =
    useForm<ChangeEmailRequestValues>({
      resolver: zodResolver(changeEmailRequestSchema),
      defaultValues: { email: "" },
    });

  const { control: verifyControl, handleSubmit: handleVerifySubmit, setError: setVerifyError } =
    useForm<ChangeEmailVerifyValues>({
      resolver: zodResolver(changeEmailVerifySchema),
      defaultValues: { code: "" },
    });

  const {
    mutateAsync: requestChange,
    isPending: isRequesting,
    error: reqError,
  } = useRequestEmailChange();
  const {
    mutateAsync: verifyChange,
    isPending: isVerifying,
    error: verifyError,
  } = useVerifyEmailChange();

  const onRequestSubmit = async (values: ChangeEmailRequestValues) => {
    try {
      const res = await requestChange(values.email);
      setPendingEmail(values.email);
      if (res.message) {
        showToast({ message: res.message, tone: "success" });
      }
    } catch (err) {
      applyApiFieldErrors(err, ["email"], setReqError);
    }
  };

  const onVerifySubmit = async (values: ChangeEmailVerifyValues) => {
    if (!pendingEmail) return;
    try {
      await verifyChange({ email: pendingEmail, code: values.code });
      showToast({
        message: APP_STRINGS.profile.emailChangedSuccess,
        tone: "success",
      });
      back();
    } catch (err) {
      applyApiFieldErrors(err, ["code"], setVerifyError);
    }
  };

  const activeError = reqError || verifyError;

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen options={{ title: APP_STRINGS.profile.changeEmail }} />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: horizontalPadding, paddingVertical: spacing.lg }}
      >
        <ResponsiveContainer variant="form" style={{ gap: spacing.lg }}>
        <Card elevated style={{ gap: spacing.md }}>
          {!pendingEmail ? (
            <>
              <FormTextField
                control={reqControl}
                name="email"
                label={APP_STRINGS.profile.newEmailLabel}
                placeholder={APP_STRINGS.auth.emailPlaceholder}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                externalError={
                  activeError ? getArabicErrorMessage(activeError) : null
                }
              />
              <Button
                title={APP_STRINGS.auth.sendOtp}
                loading={isRequesting}
                fullWidth
                onPress={() => void handleReqSubmit(onRequestSubmit)()}
              />
            </>
          ) : (
            <>
              <ThemedText variant="body" color="secondary">
                {`${APP_STRINGS.auth.otpSubtitle} ${pendingEmail}`}
              </ThemedText>
              <FormTextField
                control={verifyControl}
                name="code"
                label={APP_STRINGS.auth.otpLabel}
                placeholder={APP_STRINGS.auth.otpPlaceholder}
                keyboardType="number-pad"
                maxLength={6}
                externalError={
                  activeError ? getArabicErrorMessage(activeError) : null
                }
              />
              <Button
                title={APP_STRINGS.auth.verifyAndContinue}
                loading={isVerifying}
                fullWidth
                onPress={() => void handleVerifySubmit(onVerifySubmit)()}
              />
            </>
          )}
        </Card>
        </ResponsiveContainer>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
});
