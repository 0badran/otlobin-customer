import Constants from 'expo-constants';
import {
  AndroidImportance,
  AndroidNotificationVisibility,
  getDevicePushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { APP_STRINGS } from '@/constants/strings';
import { useAuth } from '@/contexts/auth-context';
import { useRegisterDeviceToken } from '@/hooks/fetch-hooks/use-auth-mutations';
import { tokenStorage } from '@/utils/token-storage';

const URGENT_NOTIFICATION_CHANNEL_ID = 'engzz_urgent_alerts';

setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/**
 * Registers device push token with EngZz backend when running in a native build
 * with notification permissions granted. Skips gracefully in Expo Go / simulators.
 */
export function usePushRegistration() {
  const { isAuthenticated } = useAuth();
  const { mutate: registerToken } = useRegisterDeviceToken();

  useEffect(() => {
    if (Platform.OS !== 'android' || Constants.appOwnership === 'expo') return;

    (async () => {
      try {
        await setNotificationChannelAsync(URGENT_NOTIFICATION_CHANNEL_ID, {
          name: APP_STRINGS.notifications.urgentChannelName,
          description: APP_STRINGS.notifications.urgentChannelDescription,
          importance: AndroidImportance.MAX,
          sound: 'default',
          enableVibrate: true,
          vibrationPattern: [0, 250, 250, 250],
          showBadge: true,
          lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
        });
      } catch {
        // Simulator or missing native notification module; ignore silently.
      }
    })();
  }, []);

  useEffect(() => {
    if (!isAuthenticated || Platform.OS === 'web') return;
    if (Constants.appOwnership === 'expo') return;

    let cancelled = false;
    (async () => {
      try {
        const { status: existingStatus } = await getPermissionsAsync();
        let finalStatus = existingStatus;
        if (existingStatus !== 'granted') {
          const { status } = await requestPermissionsAsync();
          finalStatus = status;
        }
        if (finalStatus !== 'granted' || cancelled) return;

        const tokenData = await getDevicePushTokenAsync();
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
