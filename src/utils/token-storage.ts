import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEYS = {
  accessToken: 'otlobin_access_token',
  refreshToken: 'otlobin_refresh_token',
  deviceToken: 'otlobin_device_token',
  selectedAreaId: 'otlobin_selected_area_id',
  selectedAddressId: 'otlobin_selected_address_id',
  guestCart: 'otlobin_guest_cart',
} as const;

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
    }
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(key);
    }
    return null;
  }
  return SecureStore.getItemAsync(key);
}

async function deleteItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    }
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export const tokenStorage = {
  async getTokens(): Promise<{ accessToken: string | null; refreshToken: string | null }> {
    const [accessToken, refreshToken] = await Promise.all([
      getItem(KEYS.accessToken),
      getItem(KEYS.refreshToken),
    ]);
    return { accessToken, refreshToken };
  },

  async setTokens(accessToken: string, refreshToken: string): Promise<void> {
    await Promise.all([setItem(KEYS.accessToken, accessToken), setItem(KEYS.refreshToken, refreshToken)]);
  },

  async clearTokens(): Promise<void> {
    await Promise.all([deleteItem(KEYS.accessToken), deleteItem(KEYS.refreshToken)]);
  },

  async getDeviceToken(): Promise<string | null> {
    return getItem(KEYS.deviceToken);
  },

  async setDeviceToken(token: string): Promise<void> {
    await setItem(KEYS.deviceToken, token);
  },

  async clearDeviceToken(): Promise<void> {
    await deleteItem(KEYS.deviceToken);
  },

  async getSelectedAreaId(): Promise<number | null> {
    const raw = await getItem(KEYS.selectedAreaId);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  },

  async setSelectedAreaId(areaId: number | null): Promise<void> {
    if (areaId === null) {
      await deleteItem(KEYS.selectedAreaId);
      return;
    }
    await setItem(KEYS.selectedAreaId, String(areaId));
  },

  async getSelectedAddressId(): Promise<number | null> {
    const raw = await getItem(KEYS.selectedAddressId);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  },

  async setSelectedAddressId(addressId: number | null): Promise<void> {
    if (addressId === null) {
      await deleteItem(KEYS.selectedAddressId);
      return;
    }
    await setItem(KEYS.selectedAddressId, String(addressId));
  },

  async getGuestCart<T>(): Promise<T[]> {
    const raw = await getItem(KEYS.guestCart);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  },

  async setGuestCart<T>(items: T[]): Promise<void> {
    if (items.length === 0) {
      await deleteItem(KEYS.guestCart);
      return;
    }
    await setItem(KEYS.guestCart, JSON.stringify(items));
  },

  async clearGuestCart(): Promise<void> {
    await deleteItem(KEYS.guestCart);
  },
};
