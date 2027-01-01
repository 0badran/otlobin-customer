import { create } from "zustand";

import type { CustomerAuthResponse, UnitType } from "@/types/api";
import { tokenStorage } from "@/utils/token-storage";

export interface GuestCartItem {
  variantId: number;
  productId: number;
  productName: string;
  variantLabel: string;
  variantCount?: number;
  unitType: UnitType;
  storeId: number;
  storeName: string;
  isStoreOpen: boolean;
  unitPricePiasters: number;
  finalUnitPricePiasters: number;
  imageUrl: string | null;
  quantity: number;
  notes: string | null;
  maxQtyPerOrder: number | null;
}

export interface AddGuestCartResult {
  ok: boolean;
  errorCode?: "MAX_STORES_EXCEEDED" | "MAX_QTY_EXCEEDED";
}

export interface AppStoreState {
  isHydrated: boolean;
  isAuthenticated: boolean;
  selectedAreaId: number | null;
  selectedAddressId: number | null;
  guestCartItems: GuestCartItem[];
  hydrate: () => Promise<void>;
  signIn: (auth: CustomerAuthResponse) => Promise<void>;
  clearSession: () => Promise<void>;
  setSelectedAreaId: (id: number | null) => Promise<void>;
  setSelectedAddressId: (id: number | null) => Promise<void>;
  addGuestCartItem: (item: GuestCartItem) => Promise<AddGuestCartResult>;
  updateGuestCartItemQty: (
    variantId: number,
    quantity: number,
  ) => Promise<void>;
  removeGuestCartItem: (variantId: number) => Promise<void>;
  clearGuestCart: () => Promise<void>;
}

export const useAppStore = create<AppStoreState>((set, get) => ({
  isHydrated: false,
  isAuthenticated: false,
  selectedAreaId: null,
  selectedAddressId: null,
  guestCartItems: [],

  hydrate: async () => {
    const [{ accessToken, refreshToken }, areaId, addressId, guestCartItems] =
      await Promise.all([
        tokenStorage.getTokens(),
        tokenStorage.getSelectedAreaId(),
        tokenStorage.getSelectedAddressId(),
        tokenStorage.getGuestCart<GuestCartItem>(),
      ]);
    set({
      isAuthenticated: Boolean(accessToken && refreshToken),
      selectedAreaId: areaId,
      selectedAddressId: addressId,
      guestCartItems,
      isHydrated: true,
    });
  },

  signIn: async (auth) => {
    await tokenStorage.setTokens(auth.accessToken, auth.refreshToken);
    set({ isAuthenticated: true });
  },

  clearSession: async () => {
    await tokenStorage.clearTokens();
    set({ isAuthenticated: false });
  },

  setSelectedAreaId: async (id) => {
    set({ selectedAreaId: id });
    await tokenStorage.setSelectedAreaId(id);
  },

  setSelectedAddressId: async (id) => {
    set({ selectedAddressId: id });
    await tokenStorage.setSelectedAddressId(id);
  },

  addGuestCartItem: async (item) => {
    const current = get().guestCartItems;
    const existingIndex = current.findIndex(
      (x) => x.variantId === item.variantId,
    );

    if (existingIndex >= 0) {
      const existing = current[existingIndex];
      const maxQty = item.maxQtyPerOrder ?? existing.maxQtyPerOrder ?? 99;
      const nextQty = existing.quantity + item.quantity;
      if (nextQty > maxQty) {
        return { ok: false, errorCode: "MAX_QTY_EXCEEDED" };
      }
      const next = current.map((x, idx) =>
        idx === existingIndex
          ? {
              ...x,
              quantity: nextQty,
              notes: item.notes ?? x.notes,
              variantCount: item.variantCount ?? x.variantCount,
              finalUnitPricePiasters: item.finalUnitPricePiasters,
              unitPricePiasters: item.unitPricePiasters,
            }
          : x,
      );
      set({ guestCartItems: next });
      await tokenStorage.setGuestCart(next);
      return { ok: true };
    }

    const distinctStores = new Set(current.map((x) => x.storeId));
    if (!distinctStores.has(item.storeId) && distinctStores.size >= 4) {
      return { ok: false, errorCode: "MAX_STORES_EXCEEDED" };
    }

    if (item.maxQtyPerOrder !== null && item.quantity > item.maxQtyPerOrder) {
      return { ok: false, errorCode: "MAX_QTY_EXCEEDED" };
    }

    const next = [...current, item];
    set({ guestCartItems: next });
    await tokenStorage.setGuestCart(next);
    return { ok: true };
  },

  updateGuestCartItemQty: async (variantId, quantity) => {
    const current = get().guestCartItems;
    const next =
      quantity <= 0
        ? current.filter((x) => x.variantId !== variantId)
        : current.map((x) =>
            x.variantId === variantId ? { ...x, quantity } : x,
          );
    set({ guestCartItems: next });
    await tokenStorage.setGuestCart(next);
  },

  removeGuestCartItem: async (variantId) => {
    const next = get().guestCartItems.filter((x) => x.variantId !== variantId);
    set({ guestCartItems: next });
    await tokenStorage.setGuestCart(next);
  },

  clearGuestCart: async () => {
    set({ guestCartItems: [] });
    await tokenStorage.clearGuestCart();
  },
}));
