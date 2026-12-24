import type { CustomerDisplayStatus } from '@/types/api/otlobin';

export const queryKeys = {
  health: ['health'] as const,
  appSettings: (coords?: { lat?: number; lng?: number }) =>
    ['customer', 'app-settings', coords?.lat ?? null, coords?.lng ?? null] as const,
  deliveryAreas: ['customer', 'delivery-areas'] as const,
  home: (params?: {
    lat?: number;
    lng?: number;
    storesLimit?: number;
    featuredLimit?: number;
  }) => ['customer', 'home', params ?? {}] as const,
  banners: ['customer', 'banners'] as const,
  categories: ['customer', 'categories'] as const,
  featuredProducts: ['customer', 'products', 'featured'] as const,
  stores: (params?: {
    categoryId?: number | null;
    search?: string;
    openOnly?: boolean;
    lat?: number;
    lng?: number;
  }) => ['customer', 'stores', params ?? {}] as const,
  storeDetail: (storeId: number, coords?: { lat?: number; lng?: number }) =>
    ['customer', 'store', storeId, coords?.lat ?? null, coords?.lng ?? null] as const,
  storeProducts: (
    storeId: number,
    params?: { subCategoryId?: number | null; search?: string; lat?: number; lng?: number }
  ) => ['customer', 'store', storeId, 'products', params ?? {}] as const,
  productSearch: (params: { q: string; categoryId?: number | null }) =>
    ['customer', 'products', 'search', params] as const,
  productDetail: (productId: number) => ['customer', 'product', productId] as const,
  me: ['customer', 'me'] as const,
  addresses: ['customer', 'addresses'] as const,
  customerIssues: ['customer', 'issues'] as const,
  cart: (addressId?: number | null) => ['cart', addressId ?? null] as const,
  orders: (status?: CustomerDisplayStatus | null) => ['orders', status ?? 'all'] as const,
  orderDetail: (orderId: number) => ['order', orderId] as const,
  orderTracking: (orderId: number) => ['order', orderId, 'tracking'] as const,
  orderIssues: (orderId: number) => ['order', orderId, 'issues'] as const,
  notifications: ['notifications'] as const,
};
