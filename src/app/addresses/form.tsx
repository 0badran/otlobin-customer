import Ionicons from "@expo/vector-icons/Ionicons";
import { zodResolver } from "@hookform/resolvers/zod";
import * as Location from "expo-location";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  AddressMapCard,
  type MapCoordinates,
} from "@/components/domain/address-map-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FilterChip } from "@/components/ui/filter-chip";
import { FormTextField } from "@/components/ui/form-text-field";
import { HeaderBackButton } from "@/components/ui/header-back-button";
import { NoticeBanner } from "@/components/ui/notice-banner";
import { ResponsiveContainer } from "@/components/ui/responsive-container";
import { ThemedText } from "@/components/ui/themed-text";
import { ThemedView } from "@/components/ui/themed-view";
import { APP_STRINGS } from "@/constants/strings";
import { useAuth } from "@/contexts/auth-context";
import {
  useCheckServiceAreaMutation,
  useReverseGeocode,
} from "@/hooks/fetch-hooks/use-catalog";
import {
  useAddresses,
  useCreateAddress,
  useUpdateAddress,
} from "@/hooks/fetch-hooks/use-customer";
import { useResponsive } from "@/hooks/use-responsive";
import { useTheme } from "@/hooks/use-theme";
import { addressFormSchema, type AddressFormValues } from "@/schemas/forms";
import { showToast } from "@/stores/feedback-store";
import type {
  CreateAddressPayload,
  GeoDeliveryAreaPreview,
  UpdateAddressPayload,
} from "@/types/api";
import { applyApiFieldErrors, getArabicErrorMessage } from "@/utils/api-errors";
import { formatPricePiasters } from "@/utils/formatters";
import {
  extractAddressFromGeoReverse,
  reverseGeocodeCoordinates,
} from "@/utils/reverse-geocode";

const DEFAULT_LAT = 31.095;
const DEFAULT_LNG = 31.3035;
const GEO_DEBOUNCE_MS = 450;

export default function AddressFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const addressId = id ? Number(id) : 0;
  const isEditing = addressId > 0;

  const { back } = useRouter();
  const { colors, radius, spacing } = useTheme();
  const { horizontalPadding } = useResponsive();
  const { setSelectedAddressId } = useAuth();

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
  const { mutateAsync: reverseGeocodeApi } = useReverseGeocode();
  const { mutateAsync: checkServiceArea } = useCheckServiceAreaMutation();

  const existing = isEditing
    ? addressesData?.addresses.find((a) => a.id === addressId)
    : undefined;

  const [previewArea, setPreviewArea] = useState<GeoDeliveryAreaPreview | null>(
    null,
  );
  const [coverageState, setCoverageState] = useState<{
    supported: boolean;
    message: string | null;
  } | null>(null);
  const [locating, setLocating] = useState(false);
  const [resolvedLocationLabel, setResolvedLocationLabel] = useState<
    string | null
  >(null);
  const [resolvingAddress, setResolvingAddress] = useState(false);
  const geocodeSeqRef = useRef(0);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const checkedExistingIdRef = useRef<number | null>(null);
  const checkedInitialNewRef = useRef(false);

  const isOutOfCoverage = coverageState?.supported === false;

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (
      !isEditing ||
      !existing ||
      checkedExistingIdRef.current === existing.id
    ) {
      return;
    }
    checkedExistingIdRef.current = existing.id;
    const reqId = ++geocodeSeqRef.current;
    setResolvingAddress(true);
    void checkServiceArea({ lat: existing.lat, lng: existing.lng })
      .then((res) => {
        if (reqId !== geocodeSeqRef.current) return;
        setCoverageState({ supported: res.supported, message: res.message });
        setPreviewArea(res.supported ? (res.deliveryArea ?? null) : null);
      })
      .catch(() => {
        // Keep form usable if initial coverage check fails transiently
      })
      .finally(() => {
        if (reqId === geocodeSeqRef.current) {
          setResolvingAddress(false);
        }
      });
  }, [isEditing, existing, checkServiceArea]);

  useEffect(() => {
    if (isEditing || checkedInitialNewRef.current) {
      return;
    }
    checkedInitialNewRef.current = true;
    const reqId = ++geocodeSeqRef.current;
    setResolvingAddress(true);
    void checkServiceArea({ lat: DEFAULT_LAT, lng: DEFAULT_LNG })
      .then((res) => {
        if (reqId !== geocodeSeqRef.current) return;
        setCoverageState({ supported: res.supported, message: res.message });
        setPreviewArea(res.supported ? (res.deliveryArea ?? null) : null);
      })
      .catch(() => {
        // Keep form usable if initial coverage check fails transiently
      })
      .finally(() => {
        if (reqId === geocodeSeqRef.current) {
          setResolvingAddress(false);
        }
      });
  }, [isEditing, checkServiceArea]);

  const {
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm<AddressFormValues>({
    resolver: zodResolver(addressFormSchema),
    defaultValues: {
      label: existing?.label ?? "البيت",
      street: existing?.street ?? "",
      building: existing?.building ?? "",
      floor: existing?.floor ?? "",
      apartment: existing?.apartment ?? "",
      phone: existing?.phone ?? "",
      secondaryPhone: existing?.secondaryPhone ?? "",
      lat: existing ? String(existing.lat) : String(DEFAULT_LAT),
      lng: existing ? String(existing.lng) : String(DEFAULT_LNG),
      isDefault: existing?.isDefault ?? false,
    },
  });

  const [currentLat, currentLng, currentLabel] = useWatch({
    control,
    name: ["lat", "lng", "label"],
  });

  const parsedLat = Number.isFinite(Number(currentLat))
    ? Number(currentLat)
    : DEFAULT_LAT;
  const parsedLng = Number.isFinite(Number(currentLng))
    ? Number(currentLng)
    : DEFAULT_LNG;

  const applyReverseGeocode = async (coords: MapCoordinates) => {
    const reqId = ++geocodeSeqRef.current;
    setResolvingAddress(true);
    try {
      const apiRes = await reverseGeocodeApi({
        lat: coords.latitude,
        lng: coords.longitude,
      }).catch(() => null);
      if (reqId !== geocodeSeqRef.current) return;

      if (apiRes && typeof apiRes.supported === "boolean") {
        setCoverageState({
          supported: apiRes.supported,
          message: apiRes.coverageMessage,
        });
        setPreviewArea(apiRes.supported ? (apiRes.deliveryArea ?? null) : null);
      } else {
        const checkRes = await checkServiceArea({
          lat: coords.latitude,
          lng: coords.longitude,
        }).catch(() => null);
        if (reqId !== geocodeSeqRef.current) return;
        if (checkRes) {
          setCoverageState({
            supported: checkRes.supported,
            message: checkRes.message,
          });
          setPreviewArea(
            checkRes.supported ? (checkRes.deliveryArea ?? null) : null,
          );
        }
      }

      const parsed =
        extractAddressFromGeoReverse(apiRes) ??
        (await reverseGeocodeCoordinates(coords));
      if (reqId !== geocodeSeqRef.current || !parsed) return;

      if (parsed.shortLabel) {
        setResolvedLocationLabel(parsed.shortLabel);
      }
      if (parsed.street && parsed.street.length >= 2) {
        setValue("street", parsed.street, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
      if (parsed.building) {
        setValue("building", parsed.building, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
    } finally {
      if (reqId === geocodeSeqRef.current) {
        setResolvingAddress(false);
      }
    }
  };

  const handleChangeLocation = (coords: MapCoordinates) => {
    setValue("lat", String(coords.latitude), {
      shouldValidate: true,
      shouldDirty: true,
    });
    setValue("lng", String(coords.longitude), {
      shouldValidate: true,
      shouldDirty: true,
    });
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    setResolvingAddress(true);
    debounceTimerRef.current = setTimeout(() => {
      void applyReverseGeocode(coords);
    }, GEO_DEBOUNCE_MS);
  };

  const handleUseGps = async (): Promise<MapCoordinates | null> => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        showToast({ message: APP_STRINGS.addresses.gpsError, tone: "danger" });
        return null;
      }
      const pos = await Location.getCurrentPositionAsync({});
      const coords = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      };
      handleChangeLocation(coords);
      showToast({ message: APP_STRINGS.addresses.gpsSuccess, tone: "success" });
      return coords;
    } catch {
      showToast({ message: APP_STRINGS.addresses.gpsError, tone: "danger" });
      return null;
    } finally {
      setLocating(false);
    }
  };

  const onSubmit = async (values: AddressFormValues) => {
    if (isOutOfCoverage) {
      return;
    }

    const labelTrimmed = values.label.trim();
    const streetTrimmed = values.street.trim();
    const buildingTrimmed = values.building.trim();
    const floorTrimmed = values.floor.trim();
    const apartmentTrimmed = values.apartment.trim();
    const phoneTrimmed = values.phone.trim();
    const secondaryPhoneValue = values.secondaryPhone.trim() || null;
    const latNum = Number(values.lat);
    const lngNum = Number(values.lng);

    try {
      if (isEditing && existing) {
        const patchPayload: UpdateAddressPayload = {};
        if (labelTrimmed !== existing.label) patchPayload.label = labelTrimmed;
        if (streetTrimmed !== existing.street)
          patchPayload.street = streetTrimmed;
        if (buildingTrimmed !== (existing.building ?? "")) {
          patchPayload.building = buildingTrimmed;
        }
        if (floorTrimmed !== (existing.floor ?? "")) {
          patchPayload.floor = floorTrimmed;
        }
        if (apartmentTrimmed !== (existing.apartment ?? "")) {
          patchPayload.apartment = apartmentTrimmed;
        }
        if (phoneTrimmed !== existing.phone) patchPayload.phone = phoneTrimmed;
        if (secondaryPhoneValue !== (existing.secondaryPhone ?? null)) {
          patchPayload.secondaryPhone = secondaryPhoneValue;
        }
        if (latNum !== existing.lat || lngNum !== existing.lng) {
          patchPayload.lat = latNum;
          patchPayload.lng = lngNum;
        }
        if (values.isDefault !== existing.isDefault) {
          patchPayload.isDefault = values.isDefault;
        }
        if (Object.keys(patchPayload).length > 0) {
          await updateAddress(patchPayload);
        }
      } else {
        const createPayload: CreateAddressPayload = {
          label: labelTrimmed,
          street: streetTrimmed,
          ...(buildingTrimmed ? { building: buildingTrimmed } : {}),
          ...(floorTrimmed ? { floor: floorTrimmed } : {}),
          ...(apartmentTrimmed ? { apartment: apartmentTrimmed } : {}),
          phone: phoneTrimmed,
          secondaryPhone: secondaryPhoneValue,
          lat: latNum,
          lng: lngNum,
          isDefault: values.isDefault,
        };
        const res = await createAddress(createPayload);
        await setSelectedAddressId(res.address.id);
      }
      back();
    } catch (err) {
      applyApiFieldErrors(
        err,
        [
          "label",
          "street",
          "building",
          "floor",
          "apartment",
          "phone",
          "secondaryPhone",
          "lat",
          "lng",
        ],
        setError,
      );
    }
  };

  const activeError = createError || updateError;
  const coordsError = errors.lat?.message ?? errors.lng?.message ?? null;

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen options={{ headerShown: false }} />

      <SafeAreaView edges={["top", "bottom"]} style={styles.flex}>
        {/* Custom Header matching reference layout */}
        <View
          style={[
            styles.header,
            {
              backgroundColor: colors.surface.raised,
              borderBottomColor: colors.border.subtle,
              paddingHorizontal: horizontalPadding,
              paddingVertical: spacing.md,
            },
          ]}
        >
          <ResponsiveContainer
            variant="form"
            style={[styles.headerInner, { gap: spacing.md }]}
          >
            <HeaderBackButton />
            <View style={[styles.headerText, { gap: spacing.xxs }]}>
              <ThemedText variant="h2">
                {isEditing
                  ? APP_STRINGS.addresses.editTitle
                  : APP_STRINGS.addresses.addTitle}
              </ThemedText>
              <ThemedText variant="caption" color="secondary">
                {isEditing
                  ? APP_STRINGS.addresses.editSubtitle
                  : APP_STRINGS.addresses.addSubtitle}
              </ThemedText>
            </View>
          </ResponsiveContainer>
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: horizontalPadding,
              paddingVertical: spacing.lg,
              paddingBottom: spacing.xxl,
            }}
            keyboardShouldPersistTaps="handled"
          >
            <ResponsiveContainer variant="form" style={{ gap: spacing.lg }}>
              {/* Card 1: Map Location Picker */}
              <AddressMapCard
                latitude={parsedLat}
                longitude={parsedLng}
                areaName={previewArea?.displayName ?? null}
                locationLabel={resolvedLocationLabel}
                resolvingAddress={resolvingAddress}
                locating={locating}
                error={coordsError}
                onChangeLocation={handleChangeLocation}
                onUseCurrentLocation={handleUseGps}
              />

              {isOutOfCoverage ? (
                <NoticeBanner
                  tone="warning"
                  message={
                    coverageState.message ??
                    APP_STRINGS.addresses.outOfCoverageNotice
                  }
                />
              ) : null}

              {/* Card 2: Delivery Address Details */}
              <Card elevated style={{ gap: spacing.md }}>
                <View style={[styles.sectionTitleRow, { gap: spacing.sm }]}>
                  <View
                    style={[
                      styles.sectionIconBadge,
                      {
                        backgroundColor: colors.brand.primarySoft,
                        borderRadius: radius.full,
                      },
                    ]}
                  >
                    <Ionicons
                      name="home-outline"
                      size={18}
                      color={colors.brand.primary}
                    />
                  </View>
                  <ThemedText variant="subtitle">
                    {APP_STRINGS.addresses.detailsSectionTitle}
                  </ThemedText>
                </View>

                {/* Auto-detected Delivery Area (Read-only) */}
                {!isOutOfCoverage && (resolvingAddress || previewArea) ? (
                  <View style={{ gap: spacing.xs }}>
                    <ThemedText variant="label" color="primary">
                      {APP_STRINGS.addresses.detectedAreaLabel}
                    </ThemedText>
                    <View
                      style={[
                        styles.areaPickerTrigger,
                        {
                          backgroundColor: colors.surface.sunken,
                          borderColor: colors.border.subtle,
                          borderRadius: radius.md,
                          paddingHorizontal: spacing.md,
                          paddingVertical: spacing.md,
                          gap: spacing.sm,
                        },
                      ]}
                    >
                      {resolvingAddress && !previewArea ? (
                        <>
                          <ActivityIndicator
                            size="small"
                            color={colors.brand.primary}
                          />
                          <ThemedText variant="small" color="muted">
                            {APP_STRINGS.addresses.checkingCoverage}
                          </ThemedText>
                        </>
                      ) : previewArea ? (
                        <>
                          <Ionicons
                            name="location"
                            size={18}
                            color={colors.brand.primary}
                          />
                          <View style={[styles.flex, { gap: spacing.xxs }]}>
                            <View
                              style={[
                                styles.detectedTitleRow,
                                { gap: spacing.xs },
                              ]}
                            >
                              <ThemedText
                                variant="bodyMedium"
                                color="primary"
                                numberOfLines={1}
                              >
                                {previewArea.displayName}
                              </ThemedText>
                              {previewArea.matchType === "nearest" ? (
                                <Badge
                                  label={APP_STRINGS.addresses.nearestAreaBadge}
                                  tone="info"
                                />
                              ) : null}
                            </View>
                            <ThemedText
                              variant="small"
                              color="muted"
                              numberOfLines={1}
                            >
                              {typeof previewArea.baseDeliveryFeePiasters ===
                              "number"
                                ? `${previewArea.zoneName} • ${APP_STRINGS.addresses.baseDeliveryFeeLabel} ${formatPricePiasters(previewArea.baseDeliveryFeePiasters)}`
                                : previewArea.zoneName}
                            </ThemedText>
                          </View>
                        </>
                      ) : null}
                    </View>
                  </View>
                ) : null}

                {/* Address Label (Required) + Quick Presets */}
                <View style={{ gap: spacing.sm }}>
                  <FormTextField
                    control={control}
                    name="label"
                    label={APP_STRINGS.addresses.labelField}
                    placeholder={APP_STRINGS.addresses.labelPlaceholder}
                    required
                    surface="sunken"
                    maxLength={60}
                  />
                  <View style={[styles.wrapRow, { gap: spacing.sm }]}>
                    {APP_STRINGS.addresses.labelPresets.map((preset) => (
                      <FilterChip
                        key={preset}
                        label={preset}
                        active={currentLabel?.trim() === preset}
                        inactiveSurface="default"
                        onPress={() =>
                          setValue("label", preset, { shouldValidate: true })
                        }
                        size="sm"
                      />
                    ))}
                  </View>
                </View>

                {/* District & Street (Required) */}
                <FormTextField
                  control={control}
                  name="street"
                  label={APP_STRINGS.addresses.streetField}
                  placeholder={APP_STRINGS.addresses.streetPlaceholder}
                  required
                  surface="sunken"
                  maxLength={255}
                />

                {/* Building / Floor / Apartment (Optional 3-column Row) */}
                <View style={[styles.row, { gap: spacing.sm }]}>
                  <View style={styles.flex}>
                    <FormTextField
                      control={control}
                      name="building"
                      label={APP_STRINGS.addresses.buildingField}
                      surface="sunken"
                      maxLength={60}
                    />
                  </View>
                  <View style={styles.flex}>
                    <FormTextField
                      control={control}
                      name="floor"
                      label={APP_STRINGS.addresses.floorField}
                      surface="sunken"
                      maxLength={20}
                    />
                  </View>
                  <View style={styles.flex}>
                    <FormTextField
                      control={control}
                      name="apartment"
                      label={APP_STRINGS.addresses.apartmentField}
                      surface="sunken"
                      maxLength={20}
                    />
                  </View>
                </View>

                {/* Primary Phone (Required) */}
                <FormTextField
                  control={control}
                  name="phone"
                  label={APP_STRINGS.addresses.phoneField}
                  placeholder={APP_STRINGS.auth.phonePlaceholder}
                  required
                  surface="sunken"
                  keyboardType="phone-pad"
                  maxLength={11}
                  style={styles.phoneInput}
                />

                {/* Secondary Phone (Optional) */}
                <FormTextField
                  control={control}
                  name="secondaryPhone"
                  label={APP_STRINGS.addresses.secondaryPhoneField}
                  placeholder={APP_STRINGS.auth.phonePlaceholder}
                  surface="sunken"
                  keyboardType="phone-pad"
                  maxLength={11}
                  style={styles.phoneInput}
                />
              </Card>

              {/* Card 3: Set as Default Address */}
              <Card elevated padding="md">
                <Controller
                  control={control}
                  name="isDefault"
                  render={({ field: { value, onChange } }) => (
                    <View style={styles.rowBetween}>
                      <ThemedText variant="bodyMedium">
                        {APP_STRINGS.addresses.setDefaultLabel}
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
                <NoticeBanner
                  tone="danger"
                  message={getArabicErrorMessage(activeError)}
                />
              ) : null}
            </ResponsiveContainer>
          </ScrollView>

          {/* Sticky Bottom Action Footer */}
          <View
            style={[
              styles.footer,
              {
                backgroundColor: colors.surface.raised,
                borderTopColor: colors.border.default,
                paddingHorizontal: horizontalPadding,
                paddingVertical: spacing.md,
              },
            ]}
          >
            <ResponsiveContainer variant="form">
              <Button
                title={
                  isEditing
                    ? APP_STRINGS.addresses.saveChangesBtn
                    : APP_STRINGS.addresses.saveAddressBtn
                }
                disabled={isOutOfCoverage || isCreating || isUpdating}
                loading={isCreating || isUpdating}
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
            </ResponsiveContainer>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    borderBottomWidth: 1,
  },
  headerInner: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerText: {
    flex: 1,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  sectionIconBadge: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  wrapRow: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  detectedTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },
  areaPickerTrigger: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderCurve: "continuous",
    minHeight: 48,
  },
  phoneInput: {
    textAlign: "right",
    writingDirection: "ltr",
  },
  footer: {
    borderTopWidth: 1,
  },
});
