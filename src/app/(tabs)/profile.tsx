import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { TextField } from '@/components/ui/text-field';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS } from '@/constants/strings';
import { useAuth } from '@/contexts/auth-context';
import { useLogout } from '@/hooks/fetch-hooks/use-auth-mutations';
import { useCloseAccount, useCustomerMe } from '@/hooks/fetch-hooks/use-customer';
import { useTheme } from '@/hooks/use-theme';
import { showDialog, showToast } from '@/stores/feedback-store';
import { getArabicErrorMessage } from '@/utils/api-errors';
import { formatPricePiasters } from '@/utils/formatters';

interface MenuItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  danger?: boolean;
  onPress: () => void;
}

function ProfileMenuItem({ icon, title, danger, onPress }: MenuItemProps) {
  const { colors, spacing } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.menuItem,
        {
          borderBottomColor: colors.border.subtle,
          paddingVertical: spacing.md,
          gap: spacing.md,
        },
      ]}>
      <Ionicons
        name={icon}
        size={20}
        color={danger ? colors.status.danger : colors.brand.secondary}
      />
      <ThemedText variant="bodyMedium" color={danger ? 'danger' : 'primary'} style={styles.flex1}>
        {title}
      </ThemedText>
      <Ionicons name="chevron-back" size={18} color={colors.text.muted} />
    </Pressable>
  );
}

export default function ProfileScreen() {
  const { push } = useRouter();
  const { colors, radius, shadows, spacing } = useTheme();
  const { isAuthenticated } = useAuth();
  const { data, isLoading, error, refetch } = useCustomerMe();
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
              await closeAccount(undefined);
              showToast({ message: APP_STRINGS.profile.closeAccountSuccess, tone: 'info' });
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
      setCloseError(getArabicErrorMessage({ error: { code: 'PASSWORD_REQUIRED', message: '' } }));
      return;
    }

    setCloseError(null);
    try {
      await closeAccount(password);
      setCloseModalOpen(false);
      setClosePassword('');
      showToast({ message: APP_STRINGS.profile.closeAccountSuccess, tone: 'info' });
    } catch (err) {
      setCloseError(getArabicErrorMessage(err));
    }
  };

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.surface.raised }]}>
        <View
          style={[
            styles.header,
            {
              backgroundColor: colors.surface.raised,
              borderBottomColor: colors.border.subtle,
              padding: spacing.lg,
            },
          ]}>
          <ThemedText variant="h2">{APP_STRINGS.profile.title}</ThemedText>
        </View>

        <ThemedView style={styles.flex}>
          <ScrollView
            contentContainerStyle={{
              padding: spacing.lg,
              gap: spacing.lg,
              paddingBottom: spacing.xxxl + 40,
            }}>
            {!isAuthenticated ? (
              <>
                <Card elevated style={{ gap: spacing.md }}>
                  <ThemedText variant="title">{APP_STRINGS.profile.guestTitle}</ThemedText>
                  <ThemedText variant="body" color="secondary">
                    {APP_STRINGS.profile.guestSubtitle}
                  </ThemedText>
                  <Button
                    title={APP_STRINGS.common.loginNow}
                    onPress={() => push('/(auth)/login')}
                    fullWidth
                  />
                </Card>

                <Card elevated padding="md">
                  <ProfileMenuItem
                    icon="help-circle-outline"
                    title={APP_STRINGS.profile.supportAndTerms}
                    onPress={() => push('/support')}
                  />
                </Card>
              </>
            ) : isLoading ? (
              <LoadingState />
            ) : error ? (
              <ErrorState message={getArabicErrorMessage(error)} onRetry={refetch} />
            ) : (
              <>
                <Card subtle style={{ gap: spacing.md }}>
                  <View style={[styles.profileRow, { gap: spacing.md }]}>
                    {data?.customer.avatarUrl ? (
                      <Image
                        source={{ uri: data.customer.avatarUrl }}
                        style={[
                          styles.avatar,
                          {
                            borderRadius: radius.full,
                            backgroundColor: colors.surface.sunken,
                          },
                        ]}
                        contentFit="cover"
                      />
                    ) : null}
                    <View style={[styles.flex1, { gap: spacing.xxs }]}>
                      <ThemedText variant="h2">{data?.customer.name}</ThemedText>
                      <ThemedText variant="body" color="secondary">
                        {data?.customer.email}
                      </ThemedText>
                      {data?.customer.phone ? (
                        <ThemedText variant="small" color="muted">
                          {data.customer.phone}
                        </ThemedText>
                      ) : null}
                    </View>
                  </View>

                  <View style={[styles.statsRow, { gap: spacing.md }]}>
                    <Card padding="md" style={styles.flex1}>
                      <ThemedText variant="small" color="muted">
                        {APP_STRINGS.profile.ordersCountLabel}
                      </ThemedText>
                      <ThemedText variant="h2">{data?.customer.ordersCount ?? 0}</ThemedText>
                    </Card>
                    <Card padding="md" style={styles.flex1}>
                      <ThemedText variant="small" color="muted">
                        {APP_STRINGS.profile.unpaidDebtLabel}
                      </ThemedText>
                      <ThemedText
                        variant="h2"
                        color={(data?.customer.unpaidDebtPiasters ?? 0) > 0 ? 'warning' : 'primary'}>
                        {formatPricePiasters(data?.customer.unpaidDebtPiasters ?? 0)}
                      </ThemedText>
                    </Card>
                  </View>
                </Card>

                <Card elevated padding="md">
                  <ProfileMenuItem
                    icon="receipt-outline"
                    title={APP_STRINGS.profile.myOrders}
                    onPress={() => push('/orders')}
                  />
                  <ProfileMenuItem
                    icon="location-outline"
                    title={APP_STRINGS.profile.addresses}
                    onPress={() => push('/addresses')}
                  />
                  <ProfileMenuItem
                    icon="notifications-outline"
                    title={APP_STRINGS.profile.notifications}
                    onPress={() => push('/notifications')}
                  />
                  <ProfileMenuItem
                    icon="chatbox-ellipses-outline"
                    title={APP_STRINGS.profile.issues}
                    onPress={() => push('/issues')}
                  />
                  <ProfileMenuItem
                    icon="person-outline"
                    title={APP_STRINGS.profile.editProfile}
                    onPress={() => push('/profile/edit')}
                  />
                  <ProfileMenuItem
                    icon="mail-outline"
                    title={APP_STRINGS.profile.changeEmail}
                    onPress={() => push('/profile/change-email')}
                  />
                  <ProfileMenuItem
                    icon="help-circle-outline"
                    title={APP_STRINGS.profile.supportAndTerms}
                    onPress={() => push('/support')}
                  />
                </Card>

                <Card elevated style={{ gap: spacing.sm }}>
                  <Button
                    title={APP_STRINGS.profile.logout}
                    variant="danger"
                    loading={isLoggingOut}
                    onPress={handleLogout}
                    fullWidth
                  />
                  <Button
                    title={APP_STRINGS.profile.closeAccount}
                    variant="outline"
                    loading={isClosing}
                    onPress={openCloseAccountFlow}
                    fullWidth
                  />
                </Card>
              </>
            )}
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
  header: {
    borderBottomWidth: 1,
  },
  statsRow: {
    flexDirection: 'row',
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 52,
    height: 52,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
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
