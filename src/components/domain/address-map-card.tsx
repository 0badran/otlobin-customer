import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import MapView, {
  UrlTile,
  type MapPressEvent,
  type Region,
} from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CloseButton } from '@/components/ui/close-button';
import { ResponsiveContainer } from '@/components/ui/responsive-container';
import { ThemedText } from '@/components/ui/themed-text';
import { APP_STRINGS } from '@/constants/strings';
import { useResponsive } from '@/hooks/use-responsive';
import { useTheme } from '@/hooks/use-theme';

const DEFAULT_DELTA = 0.004;
const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

export interface MapCoordinates {
  latitude: number;
  longitude: number;
}

export interface AddressMapCardProps {
  latitude: number;
  longitude: number;
  areaName?: string | null;
  locationLabel?: string | null;
  resolvingAddress?: boolean;
  locating?: boolean;
  error?: string | null;
  onChangeLocation: (coords: MapCoordinates) => void;
  onUseCurrentLocation: () => Promise<MapCoordinates | null>;
}

export function AddressMapCard({
  latitude,
  longitude,
  areaName,
  locationLabel,
  resolvingAddress = false,
  locating = false,
  error,
  onChangeLocation,
  onUseCurrentLocation,
}: AddressMapCardProps) {
  const { colors, radius, shadows, spacing } = useTheme();
  const { horizontalPadding, isTablet } = useResponsive();
  const previewMapRef = useRef<MapView>(null);
  const pickerMapRef = useRef<MapView>(null);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [draftCoords, setDraftCoords] = useState<MapCoordinates>({
    latitude,
    longitude,
  });

  useEffect(() => {
    previewMapRef.current?.animateToRegion(
      {
        latitude,
        longitude,
        latitudeDelta: DEFAULT_DELTA,
        longitudeDelta: DEFAULT_DELTA,
      },
      250
    );
  }, [latitude, longitude]);

  const openPicker = () => {
    setDraftCoords({ latitude, longitude });
    setPickerOpen(true);
  };

  const closePicker = () => {
    setPickerOpen(false);
  };

  const handleCardGps = async () => {
    const coords = await onUseCurrentLocation();
    if (coords) {
      setDraftCoords(coords);
    }
  };

  const handlePickerGps = async () => {
    const coords = await onUseCurrentLocation();
    if (coords) {
      setDraftCoords(coords);
      pickerMapRef.current?.animateToRegion(
        {
          latitude: coords.latitude,
          longitude: coords.longitude,
          latitudeDelta: DEFAULT_DELTA,
          longitudeDelta: DEFAULT_DELTA,
        },
        250
      );
    }
  };

  const handlePickerPress = (event: MapPressEvent) => {
    const next = event.nativeEvent.coordinate;
    setDraftCoords(next);
    pickerMapRef.current?.animateToRegion(
      {
        latitude: next.latitude,
        longitude: next.longitude,
        latitudeDelta: DEFAULT_DELTA,
        longitudeDelta: DEFAULT_DELTA,
      },
      250
    );
  };

  const handlePickerRegionComplete = (region: Region) => {
    setDraftCoords({
      latitude: region.latitude,
      longitude: region.longitude,
    });
  };

  const handleConfirmLocation = () => {
    onChangeLocation(draftCoords);
    setPickerOpen(false);
  };

  const pillText =
    locationLabel ??
    areaName ??
    `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;

  return (
    <View style={{ gap: spacing.xs }}>
      <Card
        elevated
        padding="none"
        style={[
          styles.card,
          {
            borderRadius: radius.lg,
            borderColor: error ? colors.status.danger : colors.border.default,
          },
        ]}>
        {/* Interactive Map Preview */}
        <Pressable
          onPress={openPicker}
          accessibilityRole="button"
          accessibilityLabel={APP_STRINGS.addresses.mapCardSubtitle}
          style={[
            styles.previewWrapper,
            {
              height: isTablet ? 260 : 185,
              backgroundColor: colors.surface.sunken,
            },
          ]}>
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <MapView
              ref={previewMapRef}
              style={StyleSheet.absoluteFill}
              mapType={Platform.OS === 'android' ? 'none' : 'standard'}
              initialRegion={{
                latitude,
                longitude,
                latitudeDelta: DEFAULT_DELTA,
                longitudeDelta: DEFAULT_DELTA,
              }}
              scrollEnabled={false}
              zoomEnabled={false}
              rotateEnabled={false}
              pitchEnabled={false}
              toolbarEnabled={false}
              showsCompass={false}
              showsScale={false}
              showsMyLocationButton={false}>
              <UrlTile
                urlTemplate={OSM_TILE_URL}
                maximumZ={19}
                flipY={false}
                tileSize={256}
                shouldReplaceMapContent
              />
            </MapView>
          </View>

          {/* Center Pin */}
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.centerPinOverlay]}>
            <View style={styles.pinAnchor}>
              <Ionicons
                name="location"
                size={38}
                color={colors.brand.primary}
              />
              <View
                style={[
                  styles.pinShadow,
                  {
                    backgroundColor: colors.surface.overlay,
                    borderRadius: radius.full,
                  },
                ]}
              />
            </View>
          </View>

          {/* Floating Location Pill */}
          <View
            pointerEvents="none"
            style={[
              styles.floatingPill,
              {
                top: spacing.md,
                start: spacing.md,
                maxWidth: '72%',
                backgroundColor: colors.surface.raised,
                borderColor: colors.border.subtle,
                borderRadius: radius.full,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.xs,
                gap: spacing.xs,
                boxShadow: shadows.sm,
              },
            ]}>
            {resolvingAddress ? (
              <ActivityIndicator size="small" color={colors.status.success} />
            ) : (
              <Ionicons
                name="locate-outline"
                size={15}
                color={colors.status.success}
              />
            )}
            <ThemedText variant="small" color="primary" numberOfLines={1}>
              {pillText}
            </ThemedText>
          </View>

          {/* Expand Hint Icon */}
          <View
            pointerEvents="none"
            style={[
              styles.expandHint,
              {
                top: spacing.md,
                end: spacing.md,
                backgroundColor: colors.surface.raised,
                borderColor: colors.border.subtle,
                borderRadius: radius.full,
                boxShadow: shadows.sm,
              },
            ]}>
            <Ionicons
              name="expand-outline"
              size={16}
              color={colors.text.primary}
            />
          </View>
          {/* OpenStreetMap Attribution */}
          <View
            pointerEvents="none"
            style={[
              styles.attributionBadge,
              {
                bottom: spacing.xs,
                end: spacing.xs,
                backgroundColor: colors.surface.raised,
                borderRadius: radius.xs,
                paddingHorizontal: spacing.xs,
                paddingVertical: spacing.xxs,
              },
            ]}>
            <ThemedText variant="small" color="muted" style={styles.attributionText}>
              © OpenStreetMap
            </ThemedText>
          </View>
        </Pressable>

        {/* Bottom Summary & Current Location Button */}
        <View
          style={[
            styles.cardFooter,
            {
              backgroundColor: colors.surface.raised,
              borderTopColor: colors.border.subtle,
              padding: spacing.md,
              gap: spacing.sm,
            },
          ]}>
          <View style={[styles.footerText, { gap: spacing.xxs }]}>
            <ThemedText variant="subtitle" color="primary">
              {APP_STRINGS.addresses.mapCardTitle}
              <ThemedText variant="subtitle" color="danger">
                {' *'}
              </ThemedText>
            </ThemedText>
            <ThemedText variant="small" color="secondary">
              {APP_STRINGS.addresses.mapCardSubtitle}
            </ThemedText>
          </View>

          <Pressable
            disabled={locating}
            onPress={() => void handleCardGps()}
            style={({ pressed }) => [
              styles.locationPillBtn,
              {
                backgroundColor: colors.brand.primarySoft,
                borderRadius: radius.full,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
                gap: spacing.xs,
                opacity: locating ? 0.65 : pressed ? 0.85 : 1,
              },
            ]}>
            {locating ? (
              <ActivityIndicator size="small" color={colors.brand.primary} />
            ) : (
              <Ionicons
                name="locate-outline"
                size={16}
                color={colors.brand.primary}
              />
            )}
            <ThemedText
              variant="small"
              style={{ color: colors.brand.primary }}>
              {APP_STRINGS.addresses.currentLocationBtn}
            </ThemedText>
          </Pressable>
        </View>
      </Card>

      {error ? (
        <ThemedText variant="small" color="danger">
          {error}
        </ThemedText>
      ) : null}

      {/* Fullscreen Interactive Map Picker Modal */}
      <Modal
        visible={pickerOpen}
        animationType="slide"
        onRequestClose={closePicker}>
        <SafeAreaView
          edges={['top', 'bottom']}
          style={[
            styles.modalRoot,
            { backgroundColor: colors.surface.default },
          ]}>
          <View
            style={[
              styles.modalHeader,
              {
                backgroundColor: colors.surface.raised,
                borderBottomColor: colors.border.default,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.md,
              },
            ]}>
            <ThemedText variant="title">
              {APP_STRINGS.addresses.mapPickerTitle}
            </ThemedText>
            <CloseButton onPress={closePicker} />
          </View>

          <View style={styles.modalMapContainer}>
            <MapView
              ref={pickerMapRef}
              style={StyleSheet.absoluteFill}
              mapType={Platform.OS === 'android' ? 'none' : 'standard'}
              initialRegion={{
                latitude: draftCoords.latitude,
                longitude: draftCoords.longitude,
                latitudeDelta: DEFAULT_DELTA,
                longitudeDelta: DEFAULT_DELTA,
              }}
              onPress={handlePickerPress}
              onRegionChangeComplete={handlePickerRegionComplete}
              showsCompass
              showsMyLocationButton={false}>
              <UrlTile
                urlTemplate={OSM_TILE_URL}
                maximumZ={19}
                flipY={false}
                tileSize={256}
                shouldReplaceMapContent
              />
            </MapView>

            {/* Fixed Center Pin */}
            <View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, styles.centerPinOverlay]}>
              <View style={styles.pinAnchor}>
                <Ionicons
                  name="location"
                  size={44}
                  color={colors.brand.primary}
                />
                <View
                  style={[
                    styles.pinShadow,
                    {
                      backgroundColor: colors.surface.overlay,
                      borderRadius: radius.full,
                    },
                  ]}
                />
              </View>
            </View>

            {/* Floating Instruction Pill */}
            <View
              pointerEvents="none"
              style={[
                styles.hintBanner,
                {
                  top: spacing.md,
                  marginHorizontal: spacing.lg,
                  backgroundColor: colors.surface.raised,
                  borderColor: colors.border.subtle,
                  borderRadius: radius.full,
                  paddingHorizontal: spacing.lg,
                  paddingVertical: spacing.sm,
                  boxShadow: shadows.md,
                },
              ]}>
              <ThemedText
                variant="small"
                color="secondary"
                style={styles.centerText}>
                {APP_STRINGS.addresses.mapPickerHint}
              </ThemedText>
            </View>

            {/* Floating Current Location FAB */}
            <Pressable
              disabled={locating}
              onPress={() => void handlePickerGps()}
              style={({ pressed }) => [
                styles.gpsFab,
                {
                  bottom: spacing.lg,
                  end: spacing.lg,
                  backgroundColor: colors.surface.raised,
                  borderColor: colors.border.default,
                  borderRadius: radius.full,
                  boxShadow: shadows.md,
                  opacity: locating ? 0.65 : pressed ? 0.85 : 1,
                },
              ]}>
              {locating ? (
                <ActivityIndicator size="small" color={colors.brand.primary} />
              ) : (
                <Ionicons
                  name="locate"
                  size={22}
                  color={colors.brand.primary}
                />
              )}
            </Pressable>
            {/* OpenStreetMap Attribution */}
            <View
              pointerEvents="none"
              style={[
                styles.attributionBadge,
                {
                  bottom: spacing.sm,
                  start: spacing.sm,
                  backgroundColor: colors.surface.raised,
                  borderRadius: radius.xs,
                  paddingHorizontal: spacing.xs,
                  paddingVertical: spacing.xxs,
                },
              ]}>
              <ThemedText variant="small" color="muted" style={styles.attributionText}>
                © OpenStreetMap
              </ThemedText>
            </View>
          </View>

          <View
            style={[
              styles.modalFooter,
              {
                backgroundColor: colors.surface.raised,
                borderTopColor: colors.border.default,
                paddingHorizontal: horizontalPadding,
                paddingVertical: spacing.lg,
              },
            ]}>
            <ResponsiveContainer variant="form" style={{ gap: spacing.md }}>
            <View style={[styles.coordsRow, { gap: spacing.xs }]}>
              <Ionicons
                name="location-outline"
                size={16}
                color={colors.brand.primary}
              />
              <ThemedText variant="small" color="secondary" style={styles.ltrText}>
                {`${draftCoords.latitude.toFixed(5)}, ${draftCoords.longitude.toFixed(5)}`}
              </ThemedText>
            </View>
            <Button
              title={APP_STRINGS.addresses.confirmLocation}
              size="lg"
              fullWidth
              leftIcon={
                <Ionicons
                  name="checkmark-circle-outline"
                  size={20}
                  color={colors.brand.onPrimary}
                />
              }
              onPress={handleConfirmLocation}
            />
            </ResponsiveContainer>
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
  },
  previewWrapper: {
    height: 185,
    width: '100%',
    position: 'relative',
  },
  centerPinOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinAnchor: {
    alignItems: 'center',
    transform: [{ translateY: -18 }],
  },
  pinShadow: {
    width: 10,
    height: 4,
    opacity: 0.25,
    marginTop: -4,
  },
  floatingPill: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderCurve: 'continuous',
  },
  expandHint: {
    position: 'absolute',
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
  },
  footerText: {
    flex: 1,
  },
  locationPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
  modalRoot: {
    flex: 1,
    direction: 'rtl',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  modalMapContainer: {
    flex: 1,
    position: 'relative',
  },
  hintBanner: {
    position: 'absolute',
    alignSelf: 'center',
    borderWidth: 1,
    borderCurve: 'continuous',
  },
  centerText: {
    textAlign: 'center',
  },
  gpsFab: {
    position: 'absolute',
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  modalFooter: {
    borderTopWidth: 1,
  },
  coordsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ltrText: {
    writingDirection: 'ltr',
    textAlign: 'left',
  },
  attributionBadge: {
    position: 'absolute',
    opacity: 0.85,
  },
  attributionText: {
    fontSize: 10,
    lineHeight: 14,
    writingDirection: 'ltr',
  },
});
