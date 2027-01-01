import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { NoticeBanner } from "@/components/ui/notice-banner";
import { ThemedText } from "@/components/ui/themed-text";
import { APP_STRINGS } from "@/constants/strings";
import { useTheme } from "@/hooks/use-theme";
import { API_BASE_URL } from "@/services/api/client";
import type { CustomerProfile } from "@/types/api";
import { formatPricePiasters, resolveImageUrl } from "@/utils/formatters";

interface ProfileUserCardProps {
  customer: CustomerProfile;
  onEdit: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "؟";
  if (parts.length === 1) return parts[0].charAt(0);
  return `${parts[0].charAt(0)} ${parts[1].charAt(0)}`;
}

export function ProfileUserCard({ customer, onEdit }: ProfileUserCardProps) {
  const { colors, radius, spacing } = useTheme();
  const avatarUri = resolveImageUrl(customer.avatarUrl, API_BASE_URL);

  return (
    <Card elevated style={{ gap: spacing.md }}>
      <View style={[styles.row, { gap: spacing.md }]}>
        {avatarUri ? (
          <Image
            source={{ uri: avatarUri }}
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
              variant="title"
              style={{ color: colors.brand.onPrimary }}
            >
              {getInitials(customer.name)}
            </ThemedText>
          </View>
        )}

        <View style={[styles.flex, { gap: spacing.xxs }]}>
          <ThemedText variant="h2" numberOfLines={1}>
            {customer.name}
          </ThemedText>
          {customer.email ? (
            <ThemedText variant="caption" color="muted" numberOfLines={1}>
              {customer.email}
            </ThemedText>
          ) : null}
          {customer.phone ? (
            <ThemedText variant="caption" color="muted" numberOfLines={1}>
              {customer.phone}
            </ThemedText>
          ) : null}
        </View>

        <Button
          title={APP_STRINGS.profile.editShort}
          variant="outline"
          size="sm"
          onPress={onEdit}
        />
      </View>

      {customer.unpaidDebtPiasters > 0 ? (
        <NoticeBanner
          tone="warning"
          message={`${APP_STRINGS.profile.unpaidDebtLabel}: ${formatPricePiasters(customer.unpaidDebtPiasters)}`}
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 56,
    height: 56,
  },
  initialsCircle: {
    alignItems: "center",
    justifyContent: "center",
  },
});
