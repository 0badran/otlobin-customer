import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useAuth } from '@/contexts/auth-context';
import { useRegisterDeviceToken } from '@/hooks/fetch-hooks/use-auth-mutations';
import { tokenStorage } from '@/utils/token-storage';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/**
 * Registers device push token with Otlob In backend when running in a native build
 * with notification permissions granted. Skips gracefully in Expo Go / simulators.
 */
export function usePushRegistration() {
  const { isAuthenticated } = useAuth();
  const { mutate: registerToken } = useRegisterDeviceToken();

  useEffect(() => {
    if (!isAuthenticated || Platform.OS === 'web') return;
    if (Constants.appOwnership === 'expo') return;

    let cancelled = false;
    (async () => {
      try {
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;
        if (existingStatus !== 'granted') {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }
        if (finalStatus !== 'granted' || cancelled) return;

        const tokenData = await Notifications.getDevicePushTokenAsync();
        const pushToken = typeof tokenData.data === 'string' ? tokenData.data : '';
        if (!pushToken || cancelled) return;

        const saved = await tokenStorage.getDeviceToken();
        if (saved === pushToken) return;

        const platform = Platform.OS === 'ios' ? 'ios' : 'android';
        registerToken({ token: pushToken, platform });
      } catch {
        // Simulator or missing native push entitlement; ignore silently.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, registerToken]);
}
