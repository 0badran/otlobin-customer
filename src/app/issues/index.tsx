import { zodResolver } from "@hookform/resolvers/zod";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FilterChip } from "@/components/ui/filter-chip";
import { FormTextField } from "@/components/ui/form-text-field";
import { ResponsiveContainer } from "@/components/ui/responsive-container";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { ThemedText } from "@/components/ui/themed-text";
import { ThemedView } from "@/components/ui/themed-view";
import {
  APP_STRINGS,
  ISSUE_STATUS_LABELS,
  ISSUE_TYPE_LABELS,
} from "@/constants/strings";
import { useCustomerIssues } from "@/hooks/fetch-hooks/use-customer";
import {
  useCreateOrderIssue,
  useOrderDetail,
} from "@/hooks/fetch-hooks/use-orders";
import { useResponsive } from "@/hooks/use-responsive";
import { useTheme } from "@/hooks/use-theme";
import { reportIssueSchema, type ReportIssueFormValues } from "@/schemas/forms";
import { showToast } from "@/stores/feedback-store";
import type { OrderIssueStatus, OrderIssueType } from "@/types/api";
import { applyApiFieldErrors, getArabicErrorMessage } from "@/utils/api-errors";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ISSUE_TYPES: OrderIssueType[] = [
  "missing_item",
  "damaged",
  "expired",
  "wrong_item",
];

function getIssueStatusTone(status: OrderIssueStatus): BadgeTone {
  switch (status) {
    case "resolved":
      return "success";
    case "under_review":
      return "warning";
    case "rejected":
      return "danger";
    default:
      return "info";
  }
}

export default function IssuesScreen() {
  const { orderId: orderIdParam } = useLocalSearchParams<{
    orderId?: string;
  }>();
  const parsedOrderId = orderIdParam ? Number(orderIdParam) : NaN;
  const hasOrderContext = Number.isFinite(parsedOrderId) && parsedOrderId > 0;

  const { push } = useRouter();
  const { colors, radius, spacing } = useTheme();
  const { horizontalPadding } = useResponsive();

  const {
    data: orderData,
    isLoading: isOrderLoading,
    error: orderError,
    refetch: refetchOrder,
  } = useOrderDetail(hasOrderContext ? parsedOrderId : 0);

  const {
    mutateAsync: submitIssue,
    isPending: isSubmitting,
    error: submitError,
    reset: resetSubmitError,
  } = useCreateOrderIssue(hasOrderContext ? parsedOrderId : 0);

  const {
    data: issuesData,
    isLoading: isIssuesLoading,
    error: issuesError,
    refetch: refetchIssues,
    isRefetching,
  } = useCustomerIssues();

  const [issueType, setIssueType] = useState<OrderIssueType>("missing_item");
  const [photo, setPhoto] = useState<{
    uri: string;
    name: string;
    type: string;
  } | null>(null);

  const { control, handleSubmit, reset, setError } = useForm<ReportIssueFormValues>({
    resolver: zodResolver(reportIssueSchema),
    defaultValues: { description: "" },
  });

  const handleSelectIssueType = (type: OrderIssueType) => {
    setIssueType(type);
    if (type !== "damaged") {
      setPhoto(null);
    }
    if (submitError) {
      resetSubmitError();
    }
  };

  const pickImage = async (fromCamera: boolean) => {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!perm.granted) {
      showToast({
        message: APP_STRINGS.issues.photoPermissionWarning,
        tone: "warning",
      });
      return;
    }

    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({
          mediaTypes: ["images"],
          quality: 0.8,
        })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          quality: 0.8,
        });

    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > MAX_PHOTO_BYTES) {
      showToast({ message: APP_STRINGS.orders.photoTooLarge, tone: "warning" });
      return;
    }
    setPhoto({
      uri: asset.uri,
      name: asset.fileName ?? `issue-${Date.now()}.jpg`,
      type: asset.mimeType ?? "image/jpeg",
    });
  };

  const onSubmit = async (values: ReportIssueFormValues) => {
    if (!hasOrderContext || !orderData) return;
    try {
      await submitIssue({
        issueType,
        description: values.description,
        photo: issueType === "damaged" ? photo : null,
      });
      reset({ description: "" });
      setPhoto(null);
      resetSubmitError();
      showToast({ message: APP_STRINGS.issues.submitSuccess, tone: "success" });
    } catch (err) {
      applyApiFieldErrors(err, ["description"], setError);
      showToast({ message: getArabicErrorMessage(err), tone: "danger" });
    }
  };

  const issues = issuesData?.issues ?? [];
  const storeNames = orderData
    ? orderData.stops
        .map((s) => s.storeName)
        .filter(Boolean)
        .join("، ")
    : "";
  const orderDisplay = orderData
    ? storeNames
      ? `#${orderData.order.orderNumber} — ${storeNames}`
      : `#${orderData.order.orderNumber}`
    : "";

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen options={{ title: APP_STRINGS.issues.title }} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: horizontalPadding,
            paddingVertical: spacing.lg,
            paddingBottom: spacing.xxxl,
          }}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                void refetchIssues();
                if (hasOrderContext) void refetchOrder();
              }}
              tintColor={colors.brand.secondary}
            />
          }
        >
          <ResponsiveContainer variant="reading" style={{ gap: spacing.xl }}>
            {hasOrderContext ? (
              isOrderLoading ? (
                <Card elevated>
                  <LoadingState />
                </Card>
              ) : orderError || !orderData ? (
                <Card elevated>
                  <ErrorState
                    message={getArabicErrorMessage(orderError)}
                    onRetry={refetchOrder}
                  />
                </Card>
              ) : (
                <Card elevated style={{ gap: spacing.md }}>
                  <ThemedText variant="h2">
                    {APP_STRINGS.issues.formTitle}
                  </ThemedText>

                  <View style={{ gap: spacing.xs }}>
                    <ThemedText variant="label" color="secondary">
                      {APP_STRINGS.issues.relatedOrderLabel}
                    </ThemedText>
                    <View
                      style={[
                        styles.readOnlyOrderBox,
                        {
                          backgroundColor: colors.surface.sunken,
                          borderColor: colors.border.default,
                          borderRadius: radius.md,
                          paddingHorizontal: spacing.md,
                          paddingVertical: spacing.md,
                        },
                      ]}
                    >
                      <ThemedText variant="bodyMedium">
                        {orderDisplay}
                      </ThemedText>
                    </View>
                  </View>

                  <View style={{ gap: spacing.xs }}>
                    <ThemedText variant="label" color="secondary">
                      {APP_STRINGS.issues.issueTypeLabel}
                    </ThemedText>
                    <View style={[styles.wrapRow, { gap: spacing.sm }]}>
                      {ISSUE_TYPES.map((type) => (
                        <FilterChip
                          key={type}
                          label={ISSUE_TYPE_LABELS[type]}
                          active={issueType === type}
                          onPress={() => handleSelectIssueType(type)}
                          size="md"
                        />
                      ))}
                    </View>
                  </View>

                  {issueType === "damaged" ? (
                    <View style={{ gap: spacing.xs }}>
                      <ThemedText variant="label" color="secondary">
                        {APP_STRINGS.orders.issuePhotoLabel}
                      </ThemedText>
                      <View style={[styles.actionsRow, { gap: spacing.sm }]}>
                        <Button
                          title={APP_STRINGS.orders.pickImage}
                          variant="outline"
                          size="sm"
                          style={styles.flex}
                          onPress={() => void pickImage(false)}
                        />
                        <Button
                          title={APP_STRINGS.orders.takePhoto}
                          variant="outline"
                          size="sm"
                          style={styles.flex}
                          onPress={() => void pickImage(true)}
                        />
                      </View>
                      {photo ? (
                        <View style={{ gap: spacing.xs }}>
                          <Image
                            source={{ uri: photo.uri }}
                            style={{
                              width: "100%",
                              height: 180,
                              borderRadius: radius.md,
                            }}
                            contentFit="cover"
                          />
                          <Button
                            title={APP_STRINGS.common.delete}
                            variant="ghost"
                            size="sm"
                            onPress={() => setPhoto(null)}
                          />
                        </View>
                      ) : null}
                    </View>
                  ) : null}

                  <FormTextField
                    control={control}
                    name="description"
                    label={APP_STRINGS.issues.detailsLabel}
                    placeholder={APP_STRINGS.issues.detailsPlaceholder}
                    surface="sunken"
                    multiline
                    numberOfLines={4}
                    maxLength={1000}
                    style={styles.multilineInput}
                  />

                  {submitError ? (
                    <ThemedText variant="small" color="danger">
                      {getArabicErrorMessage(submitError)}
                    </ThemedText>
                  ) : null}

                  <Button
                    title={APP_STRINGS.issues.submitButton}
                    loading={isSubmitting}
                    fullWidth
                    size="lg"
                    onPress={() => void handleSubmit(onSubmit)()}
                  />
                </Card>
              )
            ) : null}

            <View style={{ gap: spacing.md }}>
              <ThemedText variant="h2">
                {APP_STRINGS.issues.previousIssuesTitle}
              </ThemedText>

              {isIssuesLoading ? (
                <LoadingState />
              ) : issuesError ? (
                <ErrorState
                  message={getArabicErrorMessage(issuesError)}
                  onRetry={refetchIssues}
                />
              ) : issues.length === 0 ? (
                <EmptyState
                  icon="chatbox-outline"
                  title={APP_STRINGS.issues.emptyTitle}
                  subtitle={APP_STRINGS.issues.emptySubtitle}
                />
              ) : (
                <View style={{ gap: spacing.md }}>
                  {issues.map((item) => (
                    <Pressable
                      key={item.id}
                      onPress={() => push(`/orders/${item.orderId}`)}
                    >
                      <Card elevated style={{ gap: spacing.xs }}>
                        <View style={styles.rowBetween}>
                          <ThemedText
                            variant="mono"
                            style={{
                              color:
                                item.status === "open" ||
                                item.status === "under_review"
                                  ? colors.brand.primary
                                  : colors.text.muted,
                            }}
                          >
                            {item.orderNumber
                              ? `#${item.orderNumber} • #${item.id}`
                              : `#${item.id}`}
                          </ThemedText>
                          <Badge
                            label={ISSUE_STATUS_LABELS[item.status]}
                            tone={getIssueStatusTone(item.status)}
                          />
                        </View>
                        <ThemedText variant="subtitle">
                          {ISSUE_TYPE_LABELS[item.issueType]}
                        </ThemedText>
                        <ThemedText variant="body" color="secondary">
                          {item.description}
                        </ThemedText>
                        {item.adminReply ? (
                          <Card subtle padding="sm">
                            <ThemedText variant="caption" color="primary">
                              {`${APP_STRINGS.issues.adminReply} ${item.adminReply}`}
                            </ThemedText>
                          </Card>
                        ) : null}
                      </Card>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          </ResponsiveContainer>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  readOnlyOrderBox: {
    borderWidth: 1,
    borderCurve: "continuous",
  },
  wrapRow: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  multilineInput: {
    minHeight: 96,
    textAlignVertical: "top",
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
