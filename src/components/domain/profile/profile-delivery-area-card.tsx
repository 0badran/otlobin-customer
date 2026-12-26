import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { CloseButton } from '@/components/ui/close-button';
import { NoticeBanner } from '@/components/ui/notice-banner';
import { SearchInput } from '@/components/ui/search-input';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { ThemedText } from '@/components/ui/themed-text';
import { APP_STRINGS } from '@/constants/strings';
import { useAuth } from '@/contexts/auth-context';
import { useAppSettings, useDeliveryAreas } from '@/hooks/fetch-hooks/use-catalog';
import { useResponsive } from '@/hooks/use-responsive';
import { useSelectedAddress } from '@/hooks/use-selected-address';
import { useTheme } from '@/hooks/use-theme';
import { getArabicErrorMessage } from '@/utils/api-errors';
import { formatEtaRange } from '@/utils/formatters';
import { normalizeArabicForMatch } from '@/utils/reverse-geocode';

export function ProfileDeliveryAreaCard() {
  const { colors, radius, shadows, spacing } = useTheme();
  const { isTablet } = useResponsive();
  const { selectedAreaId, setSelectedAreaId } = useAuth();
  const { selectedAddress } = useSelectedAddress();

  const [modalVisible, setModalVisible] = useState(false);
  const [areaSearchQuery, setAreaSearchQuery] = useState('');

  const closeModal = () => {
    setModalVisible(false);
    setAreaSearchQuery('');
  };

  const {
    data: areasData,
    isLoading: areasLoading,
    error: areasError,
    refetch: refetchAreas,
  } = useDeliveryAreas();

  const { data: appSettings } = useAppSettings(
    selectedAddress ? { lat: selectedAddress.lat, lng: selectedAddress.lng } : undefined
  );

  const areas = useMemo(() => areasData?.areas ?? [], [areasData?.areas]);
  const filteredAreas = useMemo(() => {
    const normalized = normalizeArabicForMatch(areaSearchQuery);
    if (!normalized) return areas;
    return areas.filter((area) => {
      const name = normalizeArabicForMatch(area.name);
      const zone = normalizeArabicForMatch(area.zoneName);
      return name.includes(normalized) || zone.includes(normalized);
    });
  }, [areas, areaSearchQuery]);
  const activeAreaId = selectedAddress?.areaId ?? selectedAreaId;

  const activeArea = useMemo(
    () => (activeAreaId ? areas.find((a) => a.id === activeAreaId) ?? null : null),
    [areas, activeAreaId]
  );

  const resolvedMinMinutes =
    appSettings?.deliveryTime?.minMinutes ?? appSettings?.minMinutes;
  const resolvedMaxMinutes =
    appSettings?.deliveryTime?.maxMinutes ?? appSettings?.maxMinutes;
  const resolvedMinutes =
    appSettings?.deliveryTime?.baseDeliveryMinutes ?? appSettings?.baseDeliveryMinutes;

  const shortEtaBadge =
    typeof resolvedMinMinutes === 'number' &&
    typeof resolvedMaxMinutes === 'number' &&
    resolvedMinMinutes > 0 &&
    resolvedMaxMinutes >= resolvedMinMinutes
      ? `${resolvedMinMinutes}-${resolvedMaxMinutes} ${APP_STRINGS.home.shortMinutesUnit}`
      : typeof resolvedMinutes === 'number' && resolvedMinutes > 0
        ? `${resolvedMinutes} ${APP_STRINGS.home.shortMinutesUnit}`
        : null;

  const longEtaText =
    typeof resolvedMinMinutes === 'number' &&
    typeof resolvedMaxMinutes === 'number' &&
    resolvedMinMinutes > 0 &&
    resolvedMaxMinutes >= resolvedMinMinutes
      ? formatEtaRange(resolvedMinMinutes, resolvedMaxMinutes)
      : typeof resolvedMinutes === 'number' && resolvedMinutes > 0
        ? `${resolvedMinutes} ${APP_STRINGS.common.minutesUnit}`
        : null;

  const areaName =
    activeArea?.name ?? selectedAddress?.areaName ?? APP_STRINGS.profile.chooseDeliveryArea;
  const areaDisplayLine =
    (activeArea || selectedAddress) && longEtaText
      ? `${areaName} — ${APP_STRINGS.profile.deliveryAreaMinutesPrefix} ${longEtaText}`
      : areaName;

  const handleSelectArea = (areaId: number) => {
    void setSelectedAreaId(areaId);
    closeModal();
  };

  return (
    <>
      <Card subtle style={{ gap: spacing.sm }}>
        <View style={styles.rowBetween}>
          <View style={[styles.row, { gap: spacing.xs }]}>
            <Ionicons name="compass-outline" size={20} color={colors.brand.primary} />
            <ThemedText variant="subtitle">{APP_STRINGS.profile.deliveryAreaCardTitle}</ThemedText>
          </View>
          {shortEtaBadge ? <Badge label={shortEtaBadge} tone="success" /> : null}
        </View>

        <Pressable
          onPress={() => setModalVisible(true)}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.pickerBox,
            styles.rowBetween,
            {
              backgroundColor: pressed ? colors.surface.sunken : colors.surface.raised,
              borderColor: colors.border.default,
              borderRadius: radius.md,
              padding: spacing.md,
              gap: spacing.sm,
            },
          ]}>
          <ThemedText variant="bodyMedium" numberOfLines={1} style={styles.flex}>
            {areaDisplayLine}
          </ThemedText>
          <Ionicons name="chevron-down" size={18} color={colors.text.muted} />
        </Pressable>
      </Card>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeModal}>
        <View style={styles.modalRoot}>
          <Pressable
            style={[
              StyleSheet.absoluteFill,
              styles.modalBackdrop,
              { backgroundColor: colors.surface.overlay },
            ]}
            onPress={closeModal}
          />
          <View
            accessibilityViewIsModal
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.surface.raised,
                borderColor: colors.border.subtle,
                borderRadius: radius.xl,
                maxWidth: isTablet ? 480 : 400,
                padding: spacing.lg,
                gap: spacing.md,
                boxShadow: shadows.lg,
              },
            ]}>
            <View style={styles.rowBetween}>
              <ThemedText variant="title">{APP_STRINGS.profile.chooseDeliveryArea}</ThemedText>
              <CloseButton onPress={closeModal} />
            </View>

            {areasLoading ? (
              <LoadingState />
            ) : areasError ? (
              <ErrorState message={getArabicErrorMessage(areasError)} onRetry={refetchAreas} />
            ) : areas.length === 0 ? (
              <EmptyState icon="map-outline" title={APP_STRINGS.home.emptyAreas} />
            ) : (
              <>
                <SearchInput
                  value={areaSearchQuery}
                  onChangeText={setAreaSearchQuery}
                  placeholder={APP_STRINGS.addresses.searchAreaPlaceholder}
                />
                <ScrollView
                  style={styles.listScroll}
                  contentContainerStyle={{ gap: spacing.xs }}
                  keyboardShouldPersistTaps="handled">
                  {filteredAreas.length === 0 ? (
                    <NoticeBanner
                      tone="neutral"
                      message={APP_STRINGS.addresses.noMatchingAreas}
                      centered
                    />
                  ) : (
                    filteredAreas.map((area) => {
                      const isSelected = area.id === activeAreaId;
                      return (
                        <Pressable
                          key={area.id}
                          onPress={() => handleSelectArea(area.id)}
                          style={({ pressed }) => [
                            styles.areaRow,
                            styles.rowBetween,
                            {
                              backgroundColor: isSelected
                                ? colors.brand.primarySoft
                                : pressed
                                  ? colors.surface.sunken
                                  : colors.surface.default,
                              borderColor: isSelected ? colors.brand.primary : colors.border.subtle,
                              borderRadius: radius.md,
                              paddingHorizontal: spacing.md,
                              paddingVertical: spacing.md,
                            },
                          ]}>
                          <View style={[styles.flex, { gap: spacing.xxs }]}>
                            <ThemedText variant="bodyMedium">{area.name}</ThemedText>
                            <ThemedText variant="small" color="muted">
                              {area.zoneName}
                            </ThemedText>
                          </View>
                          {isSelected ? (
                            <Ionicons
                              name="checkmark-circle"
                              size={20}
                              color={colors.brand.primary}
                            />
                          ) : null}
                        </Pressable>
                      );
                    })
                  )}
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerBox: {
    borderWidth: 1,
    borderCurve: 'continuous',
  },
  modalRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    direction: 'rtl',
  },
  modalBackdrop: {
    opacity: 0.45,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '75%',
    borderWidth: 1,
    borderCurve: 'continuous',
  },
  listScroll: {
    flexGrow: 0,
  },
  areaRow: {
    borderWidth: 1,
    borderCurve: 'continuous',
  },
});
