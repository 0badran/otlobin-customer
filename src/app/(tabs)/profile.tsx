import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppTopHeader } from '@/components/domain/app-top-header';
import { ProfileActiveOrderBanner } from '@/components/domain/profile/profile-active-order-banner';
import { ProfileAddressesSection } from '@/components/domain/profile/profile-addresses-section';
import { ProfileDeliveryAreaCard } from '@/components/domain/profile/profile-delivery-area-card';
import { ProfilePreviousOrdersSection } from '@/components/domain/profile/profile-previous-orders-section';
import { ProfileUserCard } from '@/components/domain/profile/profile-user-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ResponsiveContainer } from '@/components/ui/responsive-container';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { TextField } from '@/components/ui/text-field';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS } from '@/constants/strings';
import { useAuth } from '@/contexts/auth-context';
import { useLogout } from '@/hooks/fetch-hooks/use-auth-mutations';
import { useAppSettings } from '@/hooks/fetch-hooks/use-catalog';
import { useCloseAccount, useCustomerMe } from '@/hooks/fetch-hooks/use-customer';
import { useOrdersInfinite } from '@/hooks/fetch-hooks/use-orders';
import { useResponsive } from '@/hooks/use-responsive';
import { useTheme } from '@/hooks/use-theme';
import { showDialog, showToast } from '@/stores/feedback-store';
import { getArabicErrorMessage } from '@/utils/api-errors';

interface SettingsRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  danger?: boolean;
  iconColor?: string;
  isLast?: boolean;
  rightSlot?: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
}

function SettingsRow({
  icon,
  title,
  danger = false,
  iconColor,
  isLast = false,
  rightSlot,
  onPress,
  disabled = false,
}: SettingsRowProps) {
  const { colors, spacing } = useTheme();
  const resolvedIconColor =
    iconColor ?? (danger ? colors.status.danger : colors.text.secondary);

  const content = (
    <View
      style={[
        styles.menuItem,
        !isLast && {
          borderBottomWidth: 1,
          borderBottomColor: colors.border.subtle,
        },
        {
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
          gap: spacing.md,
        },
      ]}>
      <Ionicons name={icon} size={20} color={resolvedIconColor} />
      <ThemedText variant="bodyMedium" color={danger ? 'danger' : 'primary'} style={styles.flex1}>
        {title}
      </ThemedText>
      {rightSlot ?? (
        onPress ? <Ionicons name="chevron-back" size={18} color={colors.text.muted} /> : null
      )}
    </View>
  );

  if (!onPress) {
    return content;
  }

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: pressed ? colors.surface.subtle : 'transparent',
        opacity: disabled ? 0.6 : 1,
      })}>
      {content}
    </Pressable>
  );
}

export default function ProfileScreen() {
  const { push } = useRouter();
  const { colors, radius, shadows, spacing } = useTheme();
  const { horizontalPadding, isLargeTablet } = useResponsive();
  const { isAuthenticated } = useAuth();

  const { data: appSettings } = useAppSettings();
  const brandNameAr = appSettings?.brandNameAr?.trim() || APP_STRINGS.appName;
  const { data, isLoading, error, refetch, isRefetching } = useCustomerMe();
  const {
    data: activeOrdersData,
    refetch: refetchActiveOrders,
    isRefetching: isRefetchingActive,
  } = useOrdersInfinite('active');
  const {
    data: completedOrdersData,
    isLoading: isCompletedLoading,
    error: completedError,
    refetch: refetchCompleted,
    isRefetching: isRefetchingCompleted,
  } = useOrdersInfinite('completed');

  const { mutate: logout, isPending: isLoggingOut } = useLogout();
  const {
    mutateAsync: closeAccount,
    isPending: isClosing,
    reset: resetCloseError,
  } = useCloseAccount();

  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [closePassword, setClosePassword] = useState('');
  const [showClosePassword, setShowClosePassword] = useState(false);
  const [closeError, setCloseError] = useState<string | null>(null);

  const hasPassword = data?.customer.hasPassword ?? false;
  const activeOrder = activeOrdersData?.pages[0]?.orders[0] ?? null;
  const completedOrders = completedOrdersData?.pages[0]?.orders ?? [];
  const refreshing = isRefetching || isRefetchingActive || isRefetchingCompleted;

  const handleRefresh = () => {
    void refetch();
    void refetchActiveOrders();
    void refetchCompleted();
  };

  const handleLogout = () => {
    showDialog({
      title: APP_STRINGS.profile.logout,
      message: APP_STRINGS.profile.logoutConfirm,
      tone: 'danger',
      dismissible: false,
      actions: [
        { label: APP_STRINGS.common.cancel, variant: 'outline' },
        { label: APP_STRINGS.common.confirm, variant: 'danger', onPress: () => logout() },
      ],
    });
  };

  const openCloseAccountFlow = () => {
    if (hasPassword) {
      setClosePassword('');
      setCloseError(null);
      setShowClosePassword(false);
      resetCloseError();
      setCloseModalOpen(true);
      return;
    }

    showDialog({
      title: APP_STRINGS.profile.closeAccount,
      message: APP_STRINGS.profile.closeAccountWarning,
      tone: 'danger',
      dismissible: false,
      actions: [
        { label: APP_STRINGS.common.cancel, variant: 'outline' },
        {
          label: APP_STRINGS.common.confirm,
          variant: 'danger',
          onPress: async () => {
            try {
              const res = await closeAccount(undefined);
              showToast({ message: res.message || APP_STRINGS.profile.closeAccountSuccess, tone: 'info' });
            } catch (err) {
              showToast({ message: getArabicErrorMessage(err), tone: 'danger' });
            }
          },
        },
      ],
    });
  };

  const handleDismissCloseModal = () => {
    if (isClosing) return;
    setCloseModalOpen(false);
    setClosePassword('');
    setCloseError(null);
  };

  const handleConfirmCloseWithPassword = async () => {
    const password = closePassword;
    if (!password) {
      setCloseError(APP_STRINGS.profile.passwordRequired);
      return;
    }

    setCloseError(null);
    try {
      const res = await closeAccount(password);
      setCloseModalOpen(false);
      setClosePassword('');
      showToast({ message: res.message || APP_STRINGS.profile.closeAccountSuccess, tone: 'info' });
    } catch (err) {
      setCloseError(getArabicErrorMessage(err));
    }
  };

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.surface.raised }]}>
        <AppTopHeader />

        <ThemedView style={styles.flex}>
          <ScrollView
            refreshControl={
              isAuthenticated ? (
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={handleRefresh}
                  tintColor={colors.brand.secondary}
                />
              ) : undefined
            }
            contentContainerStyle={{
              paddingHorizontal: horizontalPadding,
              paddingVertical: spacing.lg,
              paddingBottom: spacing.xxxl + 40,
            }}>
            <ResponsiveContainer
              variant={isLargeTablet ? 'wide' : 'reading'}
              style={{ gap: spacing.lg }}>
            {!isAuthenticated ? (
              <>
                <Card elevated style={{ gap: spacing.md }}>
                  <ThemedText variant="title">{`${APP_STRINGS.profile.guestTitlePrefix} ${brandNameAr}`}</ThemedText>
                  <ThemedText variant="body" color="secondary">
                    {APP_STRINGS.profile.guestSubtitle}
                  </ThemedText>
                  <Button
                    title={APP_STRINGS.common.loginNow}
                    onPress={() => push('/(auth)/login')}
                    fullWidth
                  />
                </Card>

                <ProfileDeliveryAreaCard />

                <Card elevated padding="none" style={styles.overflowHidden}>
                  <SettingsRow
                    icon="headset-outline"
                    title={APP_STRINGS.profile.helpAndSupport}
                    onPress={() => push('/support')}
                    isLast
                  />
                </Card>
              </>
            ) : isLoading ? (
              <LoadingState />
            ) : error || !data ? (
              <ErrorState message={getArabicErrorMessage(error)} onRetry={refetch} />
            ) : (
              <View style={isLargeTablet ? [styles.splitRow, { gap: spacing.xl }] : { gap: spacing.lg }}>
                <View style={[isLargeTablet ? styles.splitCol : null, { gap: spacing.lg }]}>
                <ProfileUserCard
                  customer={data.customer}
                  onEdit={() => push('/profile/edit')}
                />

                {activeOrder ? (
                  <ProfileActiveOrderBanner
                    order={activeOrder}
                    onPress={() => push(`/orders/${activeOrder.id}/tracking`)}
                  />
                ) : null}

                {isLargeTablet ? (
                  <Card elevated padding="none" style={styles.overflowHidden}>
                    <SettingsRow
                      icon="cash-outline"
                      iconColor={colors.status.success}
                      title={APP_STRINGS.profile.paymentMethodTitle}
                      rightSlot={<Badge label={APP_STRINGS.profile.codOnlyPill} tone="success" />}
                    />
                    <SettingsRow
                      icon="headset-outline"
                      title={APP_STRINGS.profile.helpAndSupport}
                      onPress={() => push('/support')}
                    />
                    <SettingsRow
                      icon="chatbox-ellipses-outline"
                      title={APP_STRINGS.profile.issues}
                      onPress={() => push('/issues')}
                    />
                    <SettingsRow
                      icon="mail-outline"
                      title={APP_STRINGS.profile.changeEmail}
                      onPress={() => push('/profile/change-email')}
                    />
                    <SettingsRow
                      icon="lock-closed-outline"
                      title={
                        hasPassword
                          ? APP_STRINGS.profile.changePassword
                          : APP_STRINGS.profile.setPassword
                      }
                      onPress={() => push('/profile/change-password')}
                    />
                    <SettingsRow
                      icon="log-out-outline"
                      title={APP_STRINGS.profile.logout}
                      disabled={isLoggingOut}
                      rightSlot={<View />}
                      onPress={handleLogout}
                    />
                    <SettingsRow
                      icon="trash-outline"
                      title={APP_STRINGS.profile.deleteAccount}
                      danger
                      disabled={isClosing}
                      isLast
                      onPress={openCloseAccountFlow}
                    />
                  </Card>
                ) : null}
                </View>

                <View style={[isLargeTablet ? styles.splitCol : null, { gap: spacing.lg }]}>
                <ProfileDeliveryAreaCard />

                <ProfileAddressesSection />

                <ProfilePreviousOrdersSection
                  orders={completedOrders}
                  isLoading={isCompletedLoading}
                  error={completedError}
                  onRetry={refetchCompleted}
                />

                {!isLargeTablet ? (
                  <Card elevated padding="none" style={styles.overflowHidden}>
                    <SettingsRow
                      icon="cash-outline"
                      iconColor={colors.status.success}
                      title={APP_STRINGS.profile.paymentMethodTitle}
                      rightSlot={<Badge label={APP_STRINGS.profile.codOnlyPill} tone="success" />}
                    />
                    <SettingsRow
                      icon="headset-outline"
                      title={APP_STRINGS.profile.helpAndSupport}
                      onPress={() => push('/support')}
                    />
                    <SettingsRow
                      icon="chatbox-ellipses-outline"
                      title={APP_STRINGS.profile.issues}
                      onPress={() => push('/issues')}
                    />
                    <SettingsRow
                      icon="mail-outline"
                      title={APP_STRINGS.profile.changeEmail}
                      onPress={() => push('/profile/change-email')}
                    />
                    <SettingsRow
                      icon="lock-closed-outline"
                      title={
                        hasPassword
                          ? APP_STRINGS.profile.changePassword
                          : APP_STRINGS.profile.setPassword
                      }
                      onPress={() => push('/profile/change-password')}
                    />
                    <SettingsRow
                      icon="log-out-outline"
                      title={APP_STRINGS.profile.logout}
                      disabled={isLoggingOut}
                      rightSlot={<View />}
                      onPress={handleLogout}
                    />
                    <SettingsRow
                      icon="trash-outline"
                      title={APP_STRINGS.profile.deleteAccount}
                      danger
                      disabled={isClosing}
                      isLast
                      onPress={openCloseAccountFlow}
                    />
                  </Card>
                ) : null}
                </View>
              </View>
            )}
            </ResponsiveContainer>
          </ScrollView>
        </ThemedView>
      </SafeAreaView>

      {/* Password Confirmation Modal for closing accounts with a password */}
      <Modal
        visible={closeModalOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={handleDismissCloseModal}>
        <KeyboardAvoidingView
          style={styles.modalRoot}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View
            style={[
              StyleSheet.absoluteFill,
              styles.modalBackdrop,
              { backgroundColor: colors.surface.overlay },
            ]}
          />
          <View
            accessibilityViewIsModal
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.surface.raised,
                borderColor: colors.border.subtle,
                borderRadius: radius.xl,
                padding: spacing.xl,
                gap: spacing.lg,
                boxShadow: shadows.lg,
              },
            ]}>
            <View style={[styles.modalHeader, { gap: spacing.sm }]}>
              <View
                style={[
                  styles.modalIconCircle,
                  {
                    backgroundColor: colors.status.dangerSoft,
                    borderRadius: radius.full,
                  },
                ]}>
                <Ionicons
                  name="alert-circle-outline"
                  size={28}
                  color={colors.status.danger}
                />
              </View>
              <ThemedText variant="title" style={styles.centerText}>
                {APP_STRINGS.profile.closeAccount}
              </ThemedText>
              <ThemedText variant="body" color="secondary" style={styles.centerText}>
                {APP_STRINGS.profile.closeAccountWarning}
              </ThemedText>
            </View>

            <TextField
              label={APP_STRINGS.profile.closeAccountPasswordLabel}
              placeholder={APP_STRINGS.profile.closeAccountPasswordPlaceholder}
              required
              surface="sunken"
              value={closePassword}
              onChangeText={(val) => {
                setClosePassword(val);
                if (closeError) setCloseError(null);
              }}
              secureTextEntry={!showClosePassword}
              autoCapitalize="none"
              autoCorrect={false}
              error={closeError}
              style={styles.passwordInput}
              rightSlot={
                <Pressable
                  hitSlop={8}
                  onPress={() => setShowClosePassword((prev) => !prev)}>
                  <Ionicons
                    name={showClosePassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={colors.text.muted}
                  />
                </Pressable>
              }
            />

            <View style={[styles.modalActionsRow, { gap: spacing.sm }]}>
              <Button
                title={APP_STRINGS.common.cancel}
                variant="outline"
                disabled={isClosing}
                style={styles.flex1}
                onPress={handleDismissCloseModal}
              />
              <Button
                title={APP_STRINGS.common.confirm}
                variant="danger"
                loading={isClosing}
                disabled={isClosing || closePassword.length === 0}
                style={styles.flex1}
                onPress={() => void handleConfirmCloseWithPassword()}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  flex1: {
    flex: 1,
  },
  overflowHidden: {
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  splitCol: {
    flex: 1,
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
    maxWidth: 360,
    borderWidth: 1,
    borderCurve: 'continuous',
  },
  modalHeader: {
    alignItems: 'center',
  },
  modalIconCircle: {
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    textAlign: 'center',
  },
  passwordInput: {
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  modalActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
