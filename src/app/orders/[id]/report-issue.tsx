import { zodResolver } from '@hookform/resolvers/zod';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FilterChip } from '@/components/ui/filter-chip';
import { FormTextField } from '@/components/ui/form-text-field';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS, ISSUE_TYPE_LABELS } from '@/constants/strings';
import { useCreateOrderIssue, useOrderDetail } from '@/hooks/fetch-hooks/use-orders';
import { useTheme } from '@/hooks/use-theme';
import { reportIssueSchema, type ReportIssueFormValues } from '@/schemas/forms';
import { showToast } from '@/stores/feedback-store';
import type { OrderIssueType } from '@/types/api/otlobin';
import { getArabicErrorMessage } from '@/utils/api-errors';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ISSUE_TYPES: OrderIssueType[] = ['missing_item', 'damaged', 'expired', 'wrong_item'];

export default function ReportIssueScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);
  const { back } = useRouter();
  const { radius, spacing } = useTheme();

  const { data: orderData } = useOrderDetail(orderId);
  const { mutateAsync: submitIssue, isPending, error } = useCreateOrderIssue(orderId);

  const [issueType, setIssueType] = useState<OrderIssueType>('damaged');
  const [selectedStopId, setSelectedStopId] = useState<number | null>(null);
  const [photo, setPhoto] = useState<{ uri: string; name: string; type: string } | null>(null);

  const { control, handleSubmit } = useForm<ReportIssueFormValues>({
    resolver: zodResolver(reportIssueSchema),
    defaultValues: { description: '' },
  });

  const pickImage = async (fromCamera: boolean) => {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!perm.granted) {
      showToast({
        message: 'يرجى السماح بصلاحية الوصول للصور من الإعدادات.',
        tone: 'warning',
      });
      return;
    }

    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });

    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > MAX_PHOTO_BYTES) {
      showToast({ message: APP_STRINGS.orders.photoTooLarge, tone: 'warning' });
      return;
    }
    setPhoto({
      uri: asset.uri,
      name: asset.fileName ?? `issue-${Date.now()}.jpg`,
      type: asset.mimeType ?? 'image/jpeg',
    });
  };

  const onSubmit = async (values: ReportIssueFormValues) => {
    try {
      await submitIssue({
        issueType,
        description: values.description,
        orderStopId: selectedStopId,
        photo,
      });
      showToast({ message: 'تم إرسال بلاغك بنجاح وسيتم مراجعته.', tone: 'success' });
      back();
    } catch {
      // Handled below
    }
  };

  const stops = orderData?.stops ?? [];

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen options={{ title: APP_STRINGS.orders.issueTitle }} />

      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>
        <View style={{ gap: spacing.sm }}>
          <ThemedText variant="subtitle">{APP_STRINGS.orders.issueTypeLabel}</ThemedText>
          <View style={[styles.wrapRow, { gap: spacing.sm }]}>
            {ISSUE_TYPES.map((type) => (
              <FilterChip
                key={type}
                label={ISSUE_TYPE_LABELS[type]}
                active={issueType === type}
                onPress={() => setIssueType(type)}
                size="md"
              />
            ))}
          </View>
        </View>

        {stops.length > 1 ? (
          <View style={{ gap: spacing.sm }}>
            <ThemedText variant="subtitle">{APP_STRINGS.orders.issueStopLabel}</ThemedText>
            <View style={[styles.wrapRow, { gap: spacing.sm }]}>
              <FilterChip
                label={APP_STRINGS.common.all}
                active={selectedStopId === null}
                onPress={() => setSelectedStopId(null)}
                size="md"
              />
              {stops.map((stop) => (
                <FilterChip
                  key={stop.id}
                  label={stop.storeName}
                  active={selectedStopId === stop.id}
                  onPress={() => setSelectedStopId(stop.id)}
                  size="md"
                />
              ))}
            </View>
          </View>
        ) : null}

        <Card elevated style={{ gap: spacing.md }}>
          <FormTextField
            control={control}
            name="description"
            label={APP_STRINGS.orders.issueDescLabel}
            multiline
            numberOfLines={4}
            maxLength={1000}
          />

          <ThemedText variant="label">{APP_STRINGS.orders.issuePhotoLabel}</ThemedText>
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
                style={{ width: '100%', height: 180, borderRadius: radius.md }}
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
        </Card>

        {error ? (
          <ThemedText variant="caption" color="danger">
            {getArabicErrorMessage(error)}
          </ThemedText>
        ) : null}

        <Button
          title={APP_STRINGS.orders.submitIssue}
          loading={isPending}
          fullWidth
          size="lg"
          onPress={() => void handleSubmit(onSubmit)()}
        />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
