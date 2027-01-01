import Ionicons from "@expo/vector-icons/Ionicons";
import { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { CloseButton } from "@/components/ui/close-button";
import { NoticeBanner } from "@/components/ui/notice-banner";
import { SearchInput } from "@/components/ui/search-input";
import { SectionHeader } from "@/components/ui/section-header";
import { ThemedText } from "@/components/ui/themed-text";
import { APP_STRINGS } from "@/constants/strings";
import { useResponsive } from "@/hooks/use-responsive";
import { useTheme } from "@/hooks/use-theme";
import type { DeliveryAreaItem } from "@/types/api";
import { formatPricePiasters } from "@/utils/formatters";
import { normalizeArabicForMatch } from "@/utils/reverse-geocode";

export interface AreaPickerModalProps {
  visible: boolean;
  areas: DeliveryAreaItem[];
  selectedAreaId: number | null;
  showDeliveryFeeBeforeCart?: boolean;
  onSelectArea: (area: DeliveryAreaItem) => void;
  onClose: () => void;
}

export function AreaPickerModal({
  visible,
  areas,
  selectedAreaId,
  showDeliveryFeeBeforeCart = false,
  onSelectArea,
  onClose,
}: AreaPickerModalProps) {
  const { colors, layout, radius, spacing } = useTheme();
  const { isTablet } = useResponsive();
  const [searchQuery, setSearchQuery] = useState("");

  const handleClose = () => {
    setSearchQuery("");
    onClose();
  };

  const handleSelect = (area: DeliveryAreaItem) => {
    setSearchQuery("");
    onSelectArea(area);
  };

  const filteredAreas = useMemo(() => {
    const normalized = normalizeArabicForMatch(searchQuery);
    if (!normalized) return areas;
    return areas.filter((area) => {
      const name = normalizeArabicForMatch(area.name);
      const zone = normalizeArabicForMatch(area.zoneName);
      return name.includes(normalized) || zone.includes(normalized);
    });
  }, [areas, searchQuery]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType={isTablet ? "fade" : "slide"}
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View
          style={[styles.modalRoot, isTablet ? styles.modalRootTablet : null]}
        >
          <Pressable
            style={[
              StyleSheet.absoluteFill,
              styles.backdrop,
              { backgroundColor: colors.surface.overlay },
            ]}
            onPress={handleClose}
            accessibilityRole="button"
            accessibilityLabel={APP_STRINGS.common.close}
          />

          <View
            accessibilityViewIsModal
            style={[
              styles.modalSheet,
              {
                backgroundColor: colors.surface.raised,
                borderTopLeftRadius: radius.xl,
                borderTopRightRadius: radius.xl,
                borderBottomLeftRadius: isTablet ? radius.xl : 0,
                borderBottomRightRadius: isTablet ? radius.xl : 0,
                maxWidth: isTablet ? layout.maxModalWidth : undefined,
                padding: isTablet ? spacing.xl : spacing.lg,
                gap: spacing.md,
              },
            ]}
          >
            <SectionHeader
              title={APP_STRINGS.addresses.selectAreaPlaceholder}
              rightSlot={<CloseButton onPress={handleClose} />}
            />

            <SearchInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={APP_STRINGS.addresses.searchAreaPlaceholder}
            />

            <ScrollView
              style={styles.listScroll}
              contentContainerStyle={{
                gap: spacing.sm,
                paddingBottom: spacing.sm,
              }}
              keyboardShouldPersistTaps="handled"
            >
              {filteredAreas.length === 0 ? (
                <NoticeBanner
                  tone="neutral"
                  message={APP_STRINGS.addresses.noMatchingAreas}
                  centered
                />
              ) : (
                filteredAreas.map((area) => {
                  const isSelected = selectedAreaId === area.id;
                  const feeText =
                    showDeliveryFeeBeforeCart &&
                    area.baseDeliveryFeePiasters !== undefined
                      ? formatPricePiasters(area.baseDeliveryFeePiasters)
                      : null;

                  return (
                    <Pressable
                      key={area.id}
                      onPress={() => handleSelect(area)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      style={[
                        styles.optionRow,
                        {
                          backgroundColor: isSelected
                            ? colors.brand.primarySoft
                            : colors.surface.default,
                          borderColor: isSelected
                            ? colors.border.focus
                            : colors.border.default,
                          borderRadius: radius.md,
                          padding: spacing.md,
                          gap: spacing.sm,
                        },
                      ]}
                    >
                      <View style={[styles.flex, { gap: spacing.xxs }]}>
                        <ThemedText variant="bodyMedium">
                          {area.name}
                        </ThemedText>
                        {area.description ? (
                          <ThemedText variant="small" color="muted">
                            {area.description}
                          </ThemedText>
                        ) : (
                          <ThemedText variant="small" color="muted">
                            {feeText
                              ? `${area.zoneName} • ${feeText}`
                              : area.zoneName}
                          </ThemedText>
                        )}
                      </View>
                      {isSelected ? (
                        <Ionicons
                          name="checkmark-circle"
                          size={20}
                          color={colors.brand.onPrimarySoft}
                        />
                      ) : null}
                    </Pressable>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  modalRoot: {
    flex: 1,
    justifyContent: "flex-end",
    direction: "rtl",
  },
  modalRootTablet: {
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  backdrop: {
    opacity: 0.45,
  },
  modalSheet: {
    width: "100%",
    borderCurve: "continuous",
  },
  listScroll: {
    maxHeight: 420,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderCurve: "continuous",
  },
});
