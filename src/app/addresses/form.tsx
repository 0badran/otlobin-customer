import Ionicons from "@expo/vector-icons/Ionicons";
import { zodResolver } from "@hookform/resolvers/zod";
import * as Location from "expo-location";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from "react-native";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FilterChip } from "@/components/ui/filter-chip";
import { FormTextField } from "@/components/ui/form-text-field";
import { NoticeBanner } from "@/components/ui/notice-banner";
import { ThemedText } from "@/components/ui/themed-text";
import { ThemedView } from "@/components/ui/themed-view";
import { APP_STRINGS } from "@/constants/strings";
import { useAuth } from "@/contexts/auth-context";
import { useDeliveryAreas } from "@/hooks/fetch-hooks/use-catalog";
import {
  useAddresses,
  useCreateAddress,
  useUpdateAddress,
} from "@/hooks/fetch-hooks/use-customer";
import { useTheme } from "@/hooks/use-theme";
import { addressFormSchema, type AddressFormValues } from "@/schemas/forms";
import { showToast } from "@/stores/feedback-store";
import { getArabicErrorMessage } from "@/utils/api-errors";

export default function AddressFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const addressId = id ? Number(id) : 0;
  const isEditing = addressId > 0;

  const { back } = useRouter();
  const { colors, spacing } = useTheme();
  const { selectedAreaId, setSelectedAddressId } = useAuth();

  const {
    data: areasData,
    isLoading: areasLoading,
    isFetching: areasFetching,
    error: areasError,
    refetch: refetchAreas,
  } = useDeliveryAreas();
  const areas = areasData?.areas ?? [];
  const { data: addressesData } = useAddresses();
  const {
    mutateAsync: createAddress,
    isPending: isCreating,
    error: createError,
  } = useCreateAddress();
  const {
    mutateAsync: updateAddress,
    isPending: isUpdating,
    error: updateError,
  } = useUpdateAddress(addressId);

  const existing = isEditing
    ? addressesData?.addresses.find((a) => a.id === addressId)
    : undefined;

  const [areaId, setAreaId] = useState<number | null>(
    existing?.areaId ?? selectedAreaId ?? null,
  );
  const effectiveAreaId = areaId ?? areasData?.areas[0]?.id ?? null;
  const [areaError, setAreaError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const { control, handleSubmit, setValue } = useForm<AddressFormValues>({
    resolver: zodResolver(addressFormSchema),
    defaultValues: {
      label: existing?.label ?? "المنزل",
      street: existing?.street ?? "",
      building: existing?.building ?? "",
      floor: existing?.floor ?? "",
      apartment: existing?.apartment ?? "",
      landmark: existing?.landmark ?? "",
      phone: existing?.phone ?? "",
      secondaryPhone: existing?.secondaryPhone ?? "",
      lat: existing ? String(existing.lat) : "31.2156",
      lng: existing ? String(existing.lng) : "31.3016",
      isDefault: existing?.isDefault ?? false,
    },
  });

  const [currentLat, currentLng] = useWatch({ control, name: ["lat", "lng"] });

  const handleUseGps = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        showToast({ message: APP_STRINGS.addresses.gpsError, tone: "danger" });
        return;
      }
      const pos = await Location.getCurrentPositionAsync({});
      setValue("lat", String(pos.coords.latitude), { shouldValidate: true });
      setValue("lng", String(pos.coords.longitude), { shouldValidate: true });
      showToast({ message: APP_STRINGS.addresses.gpsSuccess, tone: "success" });
    } catch {
      showToast({ message: APP_STRINGS.addresses.gpsError, tone: "danger" });
    } finally {
      setLocating(false);
    }
  };

  const onSubmit = async (values: AddressFormValues) => {
    if (!effectiveAreaId) {
      setAreaError("يرجى اختيار منطقة التوصيل.");
      return;
    }
    setAreaError(null);

    const payload = {
      areaId: effectiveAreaId,
      label: values.label,
      street: values.street,
      building: values.building.trim() || null,
      floor: values.floor.trim() || null,
      apartment: values.apartment.trim() || null,
      landmark: values.landmark.trim() || null,
      phone: values.phone.trim(),
      secondaryPhone: values.secondaryPhone.trim() || null,
      lat: Number(values.lat),
      lng: Number(values.lng),
      isDefault: values.isDefault,
    };

    try {
      if (isEditing) {
        await updateAddress(payload);
      } else {
        const res = await createAddress(payload);
        await setSelectedAddressId(res.address.id);
      }
      back();
    } catch {
      // Handled via error display
    }
  };

  const activeError = createError || updateError;

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen
        options={{
          title: isEditing
            ? APP_STRINGS.addresses.editTitle
            : APP_STRINGS.addresses.addTitle,
        }}
      />

      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          gap: spacing.lg,
          paddingBottom: spacing.xxxl,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ gap: spacing.sm }}>
          <ThemedText variant="subtitle">
            {APP_STRINGS.addresses.areaLabel}
          </ThemedText>
          {areasLoading || (areasFetching && areas.length === 0) ? (
            <View style={[styles.areasInlineState, { gap: spacing.sm }]}>
              <ActivityIndicator size="small" color={colors.brand.primary} />
              <ThemedText variant="small" color="muted">
                {APP_STRINGS.common.loading}
              </ThemedText>
            </View>
          ) : areasError ? (
            <NoticeBanner
              tone="danger"
              message={getArabicErrorMessage(areasError)}
              actionLabel={APP_STRINGS.common.retry}
              onAction={() => void refetchAreas()}
            />
          ) : areas.length === 0 ? (
            <NoticeBanner
              tone="neutral"
              message={APP_STRINGS.home.emptyAreas}
              actionLabel={APP_STRINGS.common.retry}
              onAction={() => void refetchAreas()}
            />
          ) : (
            <View style={[styles.wrapRow, { gap: spacing.sm }]}>
              {areas.map((area) => (
                <FilterChip
                  key={area.id}
                  label={area.nameAr}
                  active={effectiveAreaId === area.id}
                  onPress={() => {
                    setAreaId(area.id);
                    if (areaError) setAreaError(null);
                  }}
                  size="md"
                />
              ))}
            </View>
          )}
          {areaError ? (
            <ThemedText variant="small" color="danger">
              {areaError}
            </ThemedText>
          ) : null}
        </View>

        <Card elevated style={{ gap: spacing.md }}>
          <FormTextField
            control={control}
            name="label"
            label={APP_STRINGS.addresses.labelField}
          />
          <FormTextField
            control={control}
            name="street"
            label={APP_STRINGS.addresses.streetField}
          />
          <View style={[styles.row, { gap: spacing.sm }]}>
            <View style={styles.flex}>
              <FormTextField
                control={control}
                name="building"
                label={APP_STRINGS.addresses.buildingField}
              />
            </View>
            <View style={styles.flex}>
              <FormTextField
                control={control}
                name="floor"
                label={APP_STRINGS.addresses.floorField}
              />
            </View>
            <View style={styles.flex}>
              <FormTextField
                control={control}
                name="apartment"
                label={APP_STRINGS.addresses.apartmentField}
              />
            </View>
          </View>
          <FormTextField
            control={control}
            name="landmark"
            label={APP_STRINGS.addresses.landmarkField}
          />
          <FormTextField
            control={control}
            name="phone"
            label={APP_STRINGS.addresses.phoneField}
            placeholder={APP_STRINGS.auth.phonePlaceholder}
            keyboardType="phone-pad"
            maxLength={11}
          />
          <FormTextField
            control={control}
            name="secondaryPhone"
            label={APP_STRINGS.addresses.secondaryPhoneField}
            placeholder={APP_STRINGS.auth.phonePlaceholder}
            keyboardType="phone-pad"
            maxLength={11}
          />

          <Button
            title={APP_STRINGS.addresses.useGps}
            variant="outline"
            loading={locating}
            leftIcon={
              <Ionicons
                name="locate-outline"
                size={18}
                color={colors.text.primary}
              />
            }
            onPress={handleUseGps}
          />
          <ThemedText variant="small" color="muted">
            {`الإحداثيات الحالية: ${currentLat}, ${currentLng}`}
          </ThemedText>

          <Controller
            control={control}
            name="isDefault"
            render={({ field: { value, onChange } }) => (
              <View style={styles.rowBetween}>
                <ThemedText variant="bodyMedium">
                  تعيين كعنوان افتراضي
                </ThemedText>
                <Switch
                  value={value}
                  onValueChange={onChange}
                  trackColor={{
                    false: colors.border.default,
                    true: colors.brand.primaryPressed,
                  }}
                  thumbColor={colors.surface.raised}
                />
              </View>
            )}
          />
        </Card>

        {activeError ? (
          <ThemedText variant="caption" color="danger">
            {getArabicErrorMessage(activeError)}
          </ThemedText>
        ) : null}

        <Button
          title={APP_STRINGS.common.save}
          loading={isCreating || isUpdating}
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
    flexDirection: "row",
    flexWrap: "wrap",
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  areasInlineState: {
    flexDirection: "row",
    alignItems: "center",
  },
});
