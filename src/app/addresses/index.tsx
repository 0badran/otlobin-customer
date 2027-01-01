import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ResponsiveContainer } from '@/components/ui/responsive-container';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS } from '@/constants/strings';
import { useAuth } from '@/contexts/auth-context';
import { useAddresses, useDeleteAddress } from '@/hooks/fetch-hooks/use-customer';
import { useResponsive } from '@/hooks/use-responsive';
import { useTheme } from '@/hooks/use-theme';
import { showDialog } from '@/stores/feedback-store';
import { getArabicErrorMessage } from '@/utils/api-errors';
import { formatAddressLine } from '@/utils/reverse-geocode';

export default function AddressesScreen() {
  const { push } = useRouter();
  const { colors, spacing } = useTheme();
  const { horizontalPadding } = useResponsive();
  const { selectedAddressId, setSelectedAddressId } = useAuth();

  const { data, isLoading, error, refetch } = useAddresses();
  const { mutate: deleteAddress } = useDeleteAddress();

  const addresses = data?.addresses ?? [];

  const handleDelete = (addressId: number, label: string) => {
    showDialog({
      title: APP_STRINGS.common.delete,
      message: `متأكد إنك عايز تمسح عنوان "${label}"؟`,
      tone: 'danger',
      dismissible: false,
      actions: [
        { label: APP_STRINGS.common.cancel, variant: 'outline' },
        {
          label: APP_STRINGS.common.delete,
          variant: 'danger',
          onPress: () => deleteAddress(addressId),
        },
      ],
    });
  };

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen options={{ title: APP_STRINGS.addresses.title }} />

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={getArabicErrorMessage(error)} onRetry={refetch} />
      ) : addresses.length === 0 ? (
        <EmptyState
          icon="location-outline"
          title={APP_STRINGS.addresses.emptyTitle}
          subtitle={APP_STRINGS.addresses.emptySubtitle}
          actionLabel={APP_STRINGS.addresses.addTitle}
          onAction={() => push('/addresses/form')}
        />
      ) : (
        <>
          <ScrollView contentContainerStyle={{ paddingHorizontal: horizontalPadding, paddingVertical: spacing.lg }}>
            <ResponsiveContainer variant="reading" style={{ gap: spacing.md }}>
            {addresses.map((addr) => {
              const isSelected = addr.id === selectedAddressId;
              const isUnsupported = addr.isSupported === false;
              const addressLine = formatAddressLine({
                areaName: addr.areaName,
                areaMatchType: addr.areaMatchType,
                street: addr.street,
              });
              return (
                <Pressable
                  key={addr.id}
                  onPress={() => {
                    if (isUnsupported) {
                      push({
                        pathname: '/addresses/form',
                        params: { id: String(addr.id) },
                      });
                      return;
                    }
                    void setSelectedAddressId(addr.id);
                  }}>
                  <Card
                    elevated
                    subtle={isSelected && !isUnsupported}
                    style={{
                      borderColor: isUnsupported
                        ? colors.status.warning
                        : isSelected
                          ? colors.border.focus
                          : colors.border.default,
                      gap: spacing.xs,
                    }}>
                    <View style={styles.rowBetween}>
                      <View style={[styles.row, { gap: spacing.sm, flexWrap: 'wrap', flex: 1 }]}>
                        <ThemedText variant="subtitle">{addr.label}</ThemedText>
                        {addr.isDefault ? (
                          <Badge label={APP_STRINGS.addresses.defaultBadge} tone="brand" />
                        ) : null}
                        {isUnsupported ? (
                          <Badge label={APP_STRINGS.addresses.unsupportedBadge} tone="warning" />
                        ) : null}
                      </View>
                      {isSelected && !isUnsupported ? (
                        <Ionicons name="checkmark-circle" size={20} color={colors.brand.onPrimarySoft} />
                      ) : null}
                    </View>

                    <ThemedText variant="body" color="secondary">
                      {addressLine}
                    </ThemedText>

                    {addr.building || addr.floor || addr.apartment ? (
                      <ThemedText variant="small" color="muted">
                        {[
                          addr.building ? `عمارة ${addr.building}` : null,
                          addr.floor ? `دور ${addr.floor}` : null,
                          addr.apartment ? `شقة ${addr.apartment}` : null,
                        ]
                          .filter(Boolean)
                          .join(' • ')}
                      </ThemedText>
                    ) : null}

                    {addr.landmark ? (
                      <ThemedText variant="small" color="muted">
                        {addr.landmark}
                      </ThemedText>
                    ) : null}

                    <ThemedText variant="small" color="secondary">
                      {addr.secondaryPhone
                        ? `${addr.phone} • ${addr.secondaryPhone}`
                        : addr.phone}
                    </ThemedText>

                    <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.sm }]}>
                      <Button
                        title={
                          isUnsupported
                            ? APP_STRINGS.addresses.editLocationOnMap
                            : APP_STRINGS.common.edit
                        }
                        variant="outline"
                        size="sm"
                        onPress={() =>
                          push({ pathname: '/addresses/form', params: { id: String(addr.id) } })
                        }
                      />
                      <Button
                        title={APP_STRINGS.common.delete}
                        variant="ghost"
                        size="sm"
                        onPress={() => handleDelete(addr.id, addr.label)}
                      />
                    </View>
                  </Card>
                </Pressable>
              );
            })}
            </ResponsiveContainer>
          </ScrollView>

          <View
            style={[
              styles.footer,
              {
                backgroundColor: colors.surface.raised,
                borderTopColor: colors.border.default,
                paddingHorizontal: horizontalPadding,
                paddingVertical: spacing.lg,
              },
            ]}>
            <ResponsiveContainer variant="reading">
              <Button
                title={APP_STRINGS.addresses.addTitle}
                fullWidth
                size="lg"
                onPress={() => push('/addresses/form')}
              />
            </ResponsiveContainer>
          </View>
        </>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footer: {
    borderTopWidth: 1,
  },
});
