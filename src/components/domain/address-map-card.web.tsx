import Ionicons from '@expo/vector-icons/Ionicons';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';

import { Card } from '@/components/ui/card';
import { ThemedText } from '@/components/ui/themed-text';
import { APP_STRINGS } from '@/constants/strings';
import { useTheme } from '@/hooks/use-theme';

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
  onUseCurrentLocation,
}: AddressMapCardProps) {
  const { colors, radius, shadows, spacing } = useTheme();
  const pillText =
    locationLabel ?? areaName ?? `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;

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
        <View
          style={[
            styles.previewWrapper,
            { backgroundColor: colors.surface.subtle },
          ]}>
          {/* Subtle Stylized Grid Fallback */}
          <View
            style={[
              styles.roadHorizontal,
              { backgroundColor: colors.surface.raised },
            ]}
          />
          <View
            style={[
              styles.roadVertical,
              { backgroundColor: colors.surface.raised },
            ]}
          />

          <View style={[StyleSheet.absoluteFill, styles.centerPinOverlay]}>
            <View style={[styles.pinAnchor, { gap: spacing.xs }]}>
              <Ionicons
                name="location"
                size={38}
                color={colors.brand.primary}
              />
              <ThemedText
                variant="small"
                color="muted"
                style={[styles.fallbackText, { maxWidth: 260 }]}>
                {APP_STRINGS.addresses.webMapFallback}
              </ThemedText>
            </View>
          </View>

          <View
            style={[
              styles.floatingPill,
              {
                top: spacing.md,
                start: spacing.md,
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
        </View>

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
            <ThemedText variant="small" color="secondary" style={styles.ltrText}>
              {`${latitude.toFixed(5)}, ${longitude.toFixed(5)}`}
            </ThemedText>
          </View>

          <Pressable
            disabled={locating}
            onPress={() => void onUseCurrentLocation()}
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
    justifyContent: 'center',
    alignItems: 'center',
  },
  roadHorizontal: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 14,
  },
  roadVertical: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 14,
  },
  centerPinOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  pinAnchor: {
    alignItems: 'center',
  },
  fallbackText: {
    textAlign: 'center',
  },
  floatingPill: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderCurve: 'continuous',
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
  ltrText: {
    writingDirection: 'ltr',
    textAlign: 'left',
  },
});
