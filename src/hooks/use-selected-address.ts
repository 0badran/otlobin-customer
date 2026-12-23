import { useMemo } from 'react';

import { useAuth } from '@/contexts/auth-context';
import { useAddresses } from '@/hooks/fetch-hooks/use-customer';

/**
 * Resolves the customer's active delivery address with priority:
 * selectedAddressId -> default address -> first saved address.
 */
export function useSelectedAddress() {
  const { isAuthenticated, selectedAddressId } = useAuth();
  const { data: addressesData, isLoading } = useAddresses();

  const addresses = useMemo(
    () => addressesData?.addresses ?? [],
    [addressesData?.addresses]
  );

  const selectedAddress = useMemo(() => {
    if (!isAuthenticated || addresses.length === 0) return null;
    return (
      addresses.find((a) => a.id === selectedAddressId) ??
      addresses.find((a) => a.isDefault) ??
      addresses[0]
    );
  }, [isAuthenticated, addresses, selectedAddressId]);

  return {
    addresses,
    selectedAddress,
    activeAddressId: selectedAddress?.id ?? null,
    isLoading,
  };
}
