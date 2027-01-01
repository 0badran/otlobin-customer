import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { ThemedText } from '@/components/ui/themed-text';
import { APP_STRINGS } from '@/constants/strings';
import { useAuth } from '@/contexts/auth-context';
import {
  useAddresses,
  useDeleteAddress,
  useSetDefaultAddress,
} from '@/hooks/fetch-hooks/use-customer';
import { useTheme } from '@/hooks/use-theme';
import { showDialog, showToast } from '@/stores/feedback-store';
import { getArabicErrorMessage } from '@/utils/api-errors';
import { formatDeliveryAreaLabel } from '@/utils/formatters';
import { dedupeAddressStreet } from '@/utils/reverse-geocode';

export function ProfileAddressesSection() {
  const { push } = useRouter();
  const { colors, radius, spacing } = useTheme();
  const { setSelectedAddressId } = useAuth();

  const { data, isLoading, error, refetch } = useAddresses();
  const { mutateAsync: setDefaultAddress, isPending: isSettingDefault } = useSetDefaultAddress();
  const { mutateAsync: deleteAddress } = useDeleteAddress();

  const addresses = data?.addresses ?? [];

  const handleSetDefault = async (addressId: number) => {
    try {
      await setDefaultAddress(addressId);
      void setSelectedAddressId(addressId);
      showToast({ message: APP_STRINGS.profile.defaultUpdatedSuccess, tone: 'success' });
    } catch (err) {
      showToast({ message: getArabicErrorMessage(err), tone: 'danger' });
    }
  };

  const handleDelete = (addressId: number, label: string) => {
    showDialog({
      title: APP_STRINGS.common.delete,
      message: `${APP_STRINGS.profile.deleteAddressConfirmPrefix} "${label}"؟`,
      tone: 'danger',
      dismissible: false,
      actions: [
        { label: APP_STRINGS.common.cancel, variant: 'outline' },
        {
          label: APP_STRINGS.common.delete,
          variant: 'danger',
          onPress: async () => {
            try {
              const res = await deleteAddress(addressId);
              showToast({ message: res.message || APP_STRINGS.profile.addressDeletedSuccess, tone: 'info' });
            } catch (err) {
              showToast({ message: getArabicErrorMessage(err), tone: 'danger' });
            }
          },
        },
      ],
    });
  };

  return (
    <View style={{ gap: spacing.md }}>
      <View style={styles.rowBetween}>
        <ThemedText variant="h2">{APP_STRINGS.profile.myAddressesTitle}</ThemedText>
        <Pressable
          onPress={() => push('/addresses/form')}
          hitSlop={8}
          accessibilityRole="button"
          style={[styles.row, { gap: spacing.xs }]}>
          <ThemedText variant="label" style={{ color: colors.brand.primary }}>
            {APP_STRINGS.profile.addAddressShort}
          </ThemedText>
        </Pressable>
      </View>

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={getArabicErrorMessage(error)} onRetry={refetch} />
      ) : addresses.length === 0 ? (
        <Card subtle>
          <ThemedText variant="caption" color="muted">
            {APP_STRINGS.addresses.emptyTitle}
          </ThemedText>
        </Card>
      ) : (
        <View style={{ gap: spacing.sm }}>
          {addresses.map((addr) => {
            const isUnsupported = addr.isSupported === false;
            const areaLabel = formatDeliveryAreaLabel(
              addr.areaName,
              addr.areaMatchType
            );
            const cleanStreet = dedupeAddressStreet(addr.areaName, addr.street);
            const addressLine = [
              areaLabel,
              cleanStreet,
              addr.building ? `${APP_STRINGS.profile.buildingPrefix} ${addr.building}` : null,
              addr.landmark,
            ]
              .filter(Boolean)
              .join('، ');

            const phoneLine = addr.secondaryPhone
              ? `${addr.phone} • ${APP_STRINGS.profile.secondaryPhonePrefix} ${addr.secondaryPhone}`
              : addr.phone;

            return (
              <Pressable
                key={addr.id}
                onPress={() =>
                  push({ pathname: '/addresses/form', params: { id: String(addr.id) } })
                }>
                <Card
                  elevated
                  style={{
                    borderColor: isUnsupported
                      ? colors.status.warning
                      : addr.isDefault
                        ? colors.brand.primary
                        : colors.border.default,
                    gap: spacing.xs,
                  }}>
                  <View style={[styles.rowBetween, { gap: spacing.sm }]}>
                    <View style={[styles.row, styles.flex, { gap: spacing.sm, flexWrap: 'wrap' }]}>
                      <Ionicons
                        name={addr.label.includes('عمل') ? 'briefcase-outline' : 'location-outline'}
                        size={18}
                        color={
                          isUnsupported
                            ? colors.status.warning
                            : addr.isDefault
                              ? colors.brand.primary
                              : colors.text.secondary
                        }
                      />
                      <ThemedText variant="subtitle" numberOfLines={1}>
                        {addr.label}
                      </ThemedText>
                      {addr.isDefault ? (
                        <Badge label={APP_STRINGS.addresses.defaultBadge} tone="success" />
                      ) : null}
                      {isUnsupported ? (
                        <Badge label={APP_STRINGS.addresses.unsupportedBadge} tone="warning" />
                      ) : null}
                    </View>

                    <View style={[styles.row, { gap: spacing.sm }]}>
                      {!addr.isDefault && !isUnsupported ? (
                        <Pressable
                          disabled={isSettingDefault}
                          onPress={(e) => {
                            e.stopPropagation();
                            void handleSetDefault(addr.id);
                          }}
                          hitSlop={6}
                          style={({ pressed }) => [
                            styles.defaultChip,
                            {
                              backgroundColor: colors.surface.sunken,
                              borderRadius: radius.full,
                              paddingHorizontal: spacing.sm,
                              paddingVertical: spacing.xs,
                              opacity: pressed || isSettingDefault ? 0.65 : 1,
                            },
                          ]}>
                          <ThemedText variant="small" color="secondary">
                            {APP_STRINGS.profile.setAsDefault}
                          </ThemedText>
                        </Pressable>
                      ) : null}

                      <Pressable
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel={APP_STRINGS.common.delete}
                        onPress={(e) => {
                          e.stopPropagation();
                          handleDelete(addr.id, addr.label);
                        }}>
                        <Ionicons name="trash-outline" size={18} color={colors.text.muted} />
                      </Pressable>
                    </View>
                  </View>

                  <ThemedText variant="body" color="secondary" numberOfLines={2}>
                    {addressLine}
                  </ThemedText>
                  <ThemedText variant="small" color="muted">
                    {phoneLine}
                  </ThemedText>
                </Card>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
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
  defaultChip: {
    borderCurve: 'continuous',
  },
});
