import Ionicons from "@expo/vector-icons/Ionicons";
import { useCalendars } from "expo-localization";
import React, { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { MediaThumb } from "@/components/ui/media-thumb";
import { ThemedText } from "@/components/ui/themed-text";
import { APP_STRINGS } from "@/constants/strings";
import { useTheme } from "@/hooks/use-theme";
import type { StoreListItem } from "@/types/api";
import {
  getStoreOfferLabel,
  getStoreRatingDisplay,
  getStoreScheduleLabel,
} from "@/utils/store-card";

interface StoreCardProps {
  store: StoreListItem;
  onPress: (storeId: number) => void;
  fillHeight?: boolean;
}

export const StoreCard = memo(function StoreCard({
  store,
  onPress,
  fillHeight = false,
}: StoreCardProps) {
  const { colors, spacing } = useTheme();
  const [calendar] = useCalendars();
  const isClosed = !store.isOpen;

  const ratingDisplay = getStoreRatingDisplay(store);
  const scheduleLabel = getStoreScheduleLabel(store, calendar?.uses24hourClock);
  const offerLabel = getStoreOfferLabel(store);

  const metaItems: React.ReactNode[] = [];

  if (ratingDisplay) {
    metaItems.push(
      <View key="rating" style={[styles.ratingRow, { gap: spacing.xxs }]}>
        <Ionicons
          name="star"
          size={14}
          color={isClosed ? colors.text.muted : colors.status.success}
        />
        <ThemedText variant="small" color={isClosed ? "muted" : "secondary"}>
          {ratingDisplay.text}
        </ThemedText>
      </View>,
    );
  }

  if (scheduleLabel) {
    metaItems.push(
      <ThemedText
        key="schedule"
        variant="small"
        color="muted"
        numberOfLines={1}
      >
        {scheduleLabel}
      </ThemedText>,
    );
  }

  if (offerLabel) {
    metaItems.push(<Badge key="offer" label={offerLabel} tone="secondary" />);
  }

  return (
    <Pressable
      style={fillHeight ? styles.flex : undefined}
      onPress={() => onPress(store.id)}
    >
      <Card
        elevated
        padding="md"
        style={[
          isClosed ? styles.closedCard : undefined,
          fillHeight ? styles.flex : undefined,
        ]}
      >
        <View style={[styles.row, { gap: spacing.md }]}>
          <MediaThumb
            url={store.logoUrl}
            size={72}
            bordered
            fallbackIcon="storefront-outline"
            fallbackIconSize={26}
            fallbackIconColor={
              isClosed ? colors.text.muted : colors.brand.secondary
            }
            style={isClosed ? styles.closedLogo : undefined}
          />

          <View style={[styles.info, { gap: spacing.xs }]}>
            <ThemedText
              variant="subtitle"
              color={isClosed ? "secondary" : "primary"}
              numberOfLines={1}
            >
              {store.name}
            </ThemedText>

            <ThemedText variant="caption" color="muted" numberOfLines={1}>
              {store.addressText?.trim()
                ? `${store.categoryName} • ${store.addressText.trim()}`
                : store.categoryName}
            </ThemedText>

            {metaItems.length > 0 ? (
              <View style={[styles.metaRow, { gap: spacing.xs }]}>
                {metaItems.map((item, idx) => (
                  <React.Fragment key={idx}>
                    {idx > 0 ? (
                      <ThemedText variant="small" color="muted">
                        •
                      </ThemedText>
                    ) : null}
                    {item}
                  </React.Fragment>
                ))}
              </View>
            ) : null}
          </View>

          <View style={styles.badgeWrap}>
            <Badge
              label={
                store.isOpen
                  ? APP_STRINGS.home.openShort
                  : APP_STRINGS.home.closedCurrently
              }
              tone={store.isOpen ? "success" : "neutral"}
            />
          </View>
        </View>
      </Card>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  closedCard: {
    opacity: 0.78,
  },
  closedLogo: {
    opacity: 0.55,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  info: {
    flex: 1,
    minWidth: 0,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  badgeWrap: {
    alignSelf: "flex-start",
  },
});
