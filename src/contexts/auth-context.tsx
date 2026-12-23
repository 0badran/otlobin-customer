import { useQueryClient } from '@tanstack/react-query';
import React, { useCallback, useEffect } from 'react';

import { setOnAuthExpiredListener } from '@/services/api/client';
import { useAppStore } from '@/stores/app-store';
import type { CustomerAuthResponse } from '@/types/api/otlobin';

/**
 * Bootstraps the Zustand app store on mount and synchronizes React Query cache
 * on session expiration or sign-in.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const hydrate = useAppStore((s) => s.hydrate);
  const storeClearSession = useAppStore((s) => s.clearSession);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    setOnAuthExpiredListener(() => {
      void storeClearSession().then(() => {
        queryClient.clear();
      });
    });
    return () => setOnAuthExpiredListener(null);
  }, [queryClient, storeClearSession]);

  return <>{children}</>;
}

/**
 * Facade hook backed by `useAppStore` (Zustand) with React Query cache sync.
 */
export function useAuth() {
  const queryClient = useQueryClient();
  const isHydrated = useAppStore((s) => s.isHydrated);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const selectedAreaId = useAppStore((s) => s.selectedAreaId);
  const selectedAddressId = useAppStore((s) => s.selectedAddressId);
  const setSelectedAreaId = useAppStore((s) => s.setSelectedAreaId);
  const setSelectedAddressId = useAppStore((s) => s.setSelectedAddressId);
  const storeSignIn = useAppStore((s) => s.signIn);
  const storeClearSession = useAppStore((s) => s.clearSession);

  const signIn = useCallback(
    async (auth: CustomerAuthResponse) => {
      await storeSignIn(auth);
      await queryClient.invalidateQueries();
    },
    [queryClient, storeSignIn]
  );

  const clearSession = useCallback(async () => {
    await storeClearSession();
    queryClient.clear();
  }, [queryClient, storeClearSession]);

  return {
    isHydrated,
    isAuthenticated,
    selectedAreaId,
    selectedAddressId,
    setSelectedAreaId,
    setSelectedAddressId,
    signIn,
    clearSession,
  };
}
