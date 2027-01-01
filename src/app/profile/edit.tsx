import Ionicons from "@expo/vector-icons/Ionicons";
import { zodResolver } from "@hookform/resolvers/zod";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormTextField } from "@/components/ui/form-text-field";
import { NoticeBanner } from "@/components/ui/notice-banner";
import { ResponsiveContainer } from "@/components/ui/responsive-container";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { ThemedText } from "@/components/ui/themed-text";
import { ThemedView } from "@/components/ui/themed-view";
import { APP_STRINGS } from "@/constants/strings";
import {
  useCustomerMe,
  useUpdateCustomerProfile,
} from "@/hooks/fetch-hooks/use-customer";
import { useResponsive } from "@/hooks/use-responsive";
import { useTheme } from "@/hooks/use-theme";
import { editProfileSchema, type EditProfileFormValues } from "@/schemas/forms";
import { API_BASE_URL } from "@/services/api/client";
import { showToast } from "@/stores/feedback-store";
import type {
  CustomerProfile,
  UpdateCustomerProfilePayload,
} from "@/types/api";
import { applyApiFieldErrors, getArabicErrorMessage } from "@/utils/api-errors";
import { normalizeDigits } from "@/utils/digits";
import { resolveImageUrl } from "@/utils/formatters";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "؟";
  if (parts.length === 1) return parts[0].charAt(0);
  return `${parts[0].charAt(0)} ${parts[1].charAt(0)}`;
}

function EditProfileForm({
  customer,
  onSuccess,
}: {
  customer: CustomerProfile;
  onSuccess: () => void;
}) {
  const { colors, radius, spacing } = useTheme();
  const [selectedAvatar, setSelectedAvatar] = useState<{
    uri: string;
    name: string;
    type: string;
  } | null>(null);

  const {
    mutateAsync: updateProfile,
    isPending,
    error,
    reset: resetMutationError,
  } = useUpdateCustomerProfile();

  const { control, handleSubmit, setError } = useForm<EditProfileFormValues>({
    resolver: zodResolver(editProfileSchema),
    defaultValues: {
      name: customer.name,
      phone: customer.phone ?? "",
    },
  });

  const handlePickAvatar = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast({
        message: APP_STRINGS.issues.photoPermissionWarning,
        tone: "warning",
      });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > MAX_AVATAR_BYTES) {
      showToast({ message: APP_STRINGS.orders.photoTooLarge, tone: "warning" });
      return;
    }

    if (error) resetMutationError();
    setSelectedAvatar({
      uri: asset.uri,
      name: asset.fileName ?? `avatar-${Date.now()}.jpg`,
      type: asset.mimeType ?? "image/jpeg",
    });
  };

  const onSubmit = async (values: EditProfileFormValues) => {
    const payload: UpdateCustomerProfilePayload = {};

    if (values.name !== customer.name) {
      payload.name = values.name;
    }

    const currentPhone = customer.phone
      ? normalizeDigits(customer.phone).trim()
      : "";
    if (values.phone !== "" && values.phone !== currentPhone) {
      payload.phone = values.phone;
    }

    if (selectedAvatar) {
      payload.avatar = selectedAvatar;
    }

    if (Object.keys(payload).length === 0) {
      onSuccess();
      return;
    }

    try {
      await updateProfile(payload);
      showToast({
        message: APP_STRINGS.profile.profileUpdatedSuccess,
        tone: "success",
      });
      onSuccess();
    } catch (err) {
      applyApiFieldErrors(err, ["name", "phone"], setError);
    }
  };

  const previewUri =
    selectedAvatar?.uri ?? resolveImageUrl(customer.avatarUrl, API_BASE_URL);

  return (
    <Card elevated style={{ gap: spacing.lg }}>
      <View style={[styles.avatarSection, { gap: spacing.sm }]}>
        <View style={styles.avatarContainer}>
          <Pressable
            onPress={() => void handlePickAvatar()}
            style={styles.avatarPressable}
          >
            {previewUri ? (
              <Image
                source={{ uri: previewUri }}
                style={[
                  styles.avatar,
                  {
                    borderRadius: radius.full,
                    backgroundColor: colors.surface.sunken,
                  },
                ]}
                contentFit="cover"
              />
            ) : (
              <View
                style={[
                  styles.avatar,
                  styles.initialsCircle,
                  {
                    borderRadius: radius.full,
                    backgroundColor: colors.brand.primary,
                  },
                ]}
              >
                <ThemedText
                  variant="h1"
                  style={{ color: colors.brand.onPrimary }}
                >
                  {getInitials(customer.name)}
                </ThemedText>
              </View>
            )}

            <View
              style={[
                styles.cameraBadge,
                {
                  backgroundColor: colors.surface.raised,
                  borderColor: colors.border.subtle,
                  borderRadius: radius.full,
                },
              ]}
            >
              <Ionicons
                name="camera-outline"
                size={16}
                color={colors.text.primary}
              />
            </View>
          </Pressable>

          {selectedAvatar ? (
            <Pressable
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={APP_STRINGS.profile.removeSelectedAvatar}
              onPress={() => setSelectedAvatar(null)}
              style={[
                styles.removeBadge,
                {
                  backgroundColor: colors.status.danger,
                  borderColor: colors.surface.raised,
                  borderRadius: radius.full,
                },
              ]}
            >
              <Ionicons name="close" size={14} color={colors.brand.onPrimary} />
            </Pressable>
          ) : null}
        </View>

        <Pressable hitSlop={8} onPress={() => void handlePickAvatar()}>
          <ThemedText variant="label" style={{ color: colors.brand.primary }}>
            {APP_STRINGS.profile.changeAvatar}
          </ThemedText>
        </Pressable>
      </View>

      <View style={{ gap: spacing.md }}>
        <FormTextField
          control={control}
          name="name"
          label={APP_STRINGS.auth.nameLabel}
          placeholder={APP_STRINGS.auth.namePlaceholder}
          required
          maxLength={120}
        />

        <FormTextField
          control={control}
          name="phone"
          label={APP_STRINGS.profile.phoneLabel}
          placeholder={APP_STRINGS.auth.phonePlaceholder}
          keyboardType="phone-pad"
          maxLength={11}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.ltrInput}
        />
      </View>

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

export default function EditProfileScreen() {
  const { back } = useRouter();
  const { spacing } = useTheme();
  const { horizontalPadding } = useResponsive();
  const { data, isLoading, error, refetch } = useCustomerMe();

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen options={{ title: APP_STRINGS.profile.editProfile }} />
      {isLoading ? (
        <LoadingState />
      ) : error || !data ? (
        <ErrorState message={getArabicErrorMessage(error)} onRetry={refetch} />
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: horizontalPadding,
              paddingVertical: spacing.lg,
            }}
            keyboardShouldPersistTaps="handled"
          >
            <ResponsiveContainer variant="form" style={{ gap: spacing.lg }}>
              <EditProfileForm customer={data.customer} onSuccess={back} />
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
  avatarSection: {
    alignItems: "center",
  },
  avatarContainer: {
    position: "relative",
  },
  avatarPressable: {
    position: "relative",
  },
  avatar: {
    width: 88,
    height: 88,
  },
  initialsCircle: {
    alignItems: "center",
    justifyContent: "center",
  },
  cameraBadge: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: 30,
    height: 30,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  removeBadge: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 24,
    height: 24,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  ltrInput: {
    textAlign: "left",
    writingDirection: "ltr",
  },
});
