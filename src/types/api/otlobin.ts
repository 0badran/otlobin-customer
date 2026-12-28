/**
 * Otlobin API - customer response shapes.
 * Source: github.com/0badran/Otlobin-api, branch `main`, commit 63fef0f (2026-12-20).
 */

export type UserRole =
  | "customer"
  | "store_user"
  | "driver"
  | "shipping_company"
  | "admin";

export type UnitType = "piece" | "kg" | "gram" | "pack" | "amount_pack";

export type DiscountType = "none" | "percentage" | "fixed";

export type CustomerDisplayStatus =
  | "preparing_order"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export type CustomerTimelineStatus = CustomerDisplayStatus;

export type CustomerOrderFilter = "active" | "completed" | "cancelled";

export type StopStatus =
  | "awaiting_store"
  | "accepted"
  | "rejected"
  | "timed_out"
  | "driver_arrived"
  | "picked_up"
  | "returning"
  | "returned"
  | "emergency_cancelled"
  | "customer_cancelled";

export type SubstitutionPreference = "refund" | "substitute";

export type OrderIssueType =
  | "missing_item"
  | "damaged"
  | "expired"
  | "wrong_item";

export type OrderIssueStatus =
  | "open"
  | "under_review"
  | "resolved"
  | "rejected";

export type ItemUnavailabilityReason =
  | "PRODUCT_ARCHIVED"
  | "PRODUCT_PAUSED"
  | "VARIANT_ARCHIVED"
  | "VARIANT_PAUSED";

export type ReorderSkipReason =
  | "ITEM_REMOVED"
  | "STORE_UNAVAILABLE"
  | "STORE_CLOSED"
  | "MAX_QTY_EXCEEDED"
  | "MAX_STORES_EXCEEDED"
  | "MULTI_STOP_NOT_ALLOWED"
  | "PRODUCT_ARCHIVED"
  | "PRODUCT_PAUSED"
  | "VARIANT_ARCHIVED"
  | "VARIANT_PAUSED";

export interface StoreCategory {
  id: number;
  slug: string;
  name: string;
  iconUrl: string | null;
  defaultCommissionBps: number;
  allowMultiStop: boolean;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
}

export interface CategoriesResponse {
  categories: StoreCategory[];
}

export interface StoreListItem {
  id: number;
  name: string;
  logoUrl: string | null;
  coverUrl: string | null;
  addressText: string | null;
  categoryId: number;
  categoryName: string;
  isOpen: boolean;
  closesAt?: string | null;
  opensAt?: string | null;
  opensInDays?: number | null;
  hasOffers?: boolean;
  maxDiscountPercent?: number | null;
  isNew?: boolean;
  ratingAvg: number;
  ratingCount: number;
  distanceMeters: number | null;
}

export interface StoreListResponse {
  stores: StoreListItem[];
}

export interface HomeBanner {
  id: number;
  imageUrl: string;
  sortOrder: number;
}

export interface BannersResponse {
  banners: HomeBanner[];
}

export interface HomeCategory {
  id: number;
  slug: string;
  name: string;
  iconUrl: string | null;
  allowMultiStop: boolean;
  sortOrder: number;
}

export interface FeaturedProductItem {
  productId: number;
  name: string;
  featuredLabel: string | null;
  storeId: number;
  storeName: string;
  categoryId: number;
  imageUrl: string | null;
  variantId: number | null;
  variantLabel: string | null;
  variantCount: number;
  unitType: UnitType;
  pricePiasters: number | null;
  startingPricePiasters: number | null;
  discountType: DiscountType | null;
  discountValue: number | null;
  discountEndsAt: string | null;
  isOpen: boolean;
}

export interface FeaturedProductsResponse {
  products: FeaturedProductItem[];
}

export type DeliveryTimeSource =
  | "nearest_shipping_company"
  | "default_settings";

export interface DeliveryTimeInfo {
  baseDeliveryMinutes: number;
  extraStopDeliveryMinutes: number;
  bufferMinutes?: number;
  minMinutes?: number;
  maxMinutes?: number;
  source?: DeliveryTimeSource;
  nearestCompanyDistanceMeters?: number | null;
}

export interface HomeFeedResponse {
  banners: HomeBanner[];
  categories: HomeCategory[];
  nearbyStores: StoreListItem[];
  featuredProducts: FeaturedProductItem[];
  deliveryTime: DeliveryTimeInfo;
  serviceCoverage?: ServiceCoverageResult | null;
}

export interface WorkingHour {
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  isClosedDay: boolean;
}

export interface StoreDetail {
  id: number;
  name: string;
  logoUrl: string | null;
  coverUrl: string | null;
  categoryId: number;
  categoryName: string;
  phone: string;
  addressText: string | null;
  isOpen: boolean;
  closesAt?: string | null;
  opensAt?: string | null;
  opensInDays?: number | null;
  hasOffers?: boolean;
  maxDiscountPercent?: number | null;
  isNew?: boolean;
  estimatedDeliveryMinutes: number;
  ratingAvg: number;
  ratingCount: number;
  distanceMeters?: number | null;
  workingHours: WorkingHour[];
}

export interface StoreDetailResponse {
  store: StoreDetail;
}

export interface StoreSummaryForProducts {
  id: number;
  name: string;
  logoUrl: string | null;
  isOpen: boolean;
  closesAt?: string | null;
  opensAt?: string | null;
  opensInDays?: number | null;
  hasOffers?: boolean;
  maxDiscountPercent?: number | null;
  isNew?: boolean;
  ratingAvg: number;
  ratingCount: number;
  distanceMeters?: number | null;
}

export interface StoreSubCategory {
  id: number;
  storeId: number;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export interface CatalogVariant {
  id: number;
  label: string;
  unitType: UnitType;
  pricePiasters: number;
  finalPricePiasters: number;
  discountType: DiscountType;
  discountValue: number;
  discountEndsAt: string | null;
  isAvailable: boolean;
}

export interface CatalogProduct {
  id: number;
  subCategoryId: number | null;
  masterProductId: number | null;
  name: string;
  description: string | null;
  unitType: UnitType;
  barcode: string | null;
  isAvailable: boolean;
  maxQtyPerOrder: number | null;
  images: string[];
  variants: CatalogVariant[];
}

export interface StoreProductsResponse {
  store: StoreSummaryForProducts;
  subCategories: StoreSubCategory[];
  products: CatalogProduct[];
}

export interface ProductSearchResult {
  productId: number;
  name: string;
  storeId: number;
  storeName: string;
  categoryId: number;
  imageUrl: string | null;
  variantLabel: string;
  variantCount: number;
  pricePiasters: number;
  startingPricePiasters: number | null;
}

export interface ProductSearchResponse {
  results: ProductSearchResult[];
}

export interface StoreSummaryForProduct {
  id: number;
  name: string;
  isOpen: boolean;
  estimatedDeliveryMinutes: number;
}

export interface ProductDetailResponse {
  product: CatalogProduct;
  store: StoreSummaryForProduct;
}

export interface AppSettings {
  supportPhone: string | null;
  supportWhatsapp: string | null;
  supportEmail: string | null;
  termsUrl: string | null;
  minOrderEnabled: boolean;
  minOrderAmountPiasters: number | null;
  baseDeliveryMinutes: number;
  extraStopDeliveryMinutes: number;
  bufferMinutes?: number;
  minMinutes?: number;
  maxMinutes?: number;
  source?: DeliveryTimeSource;
  nearestCompanyDistanceMeters?: number | null;
  deliveryTime?: DeliveryTimeInfo;
}

export type AppSettingsResponse = AppSettings;

export interface DeliveryAreaItem {
  id: number;
  name: string;
  zoneId: number;
  zoneName: string;
  baseDeliveryFeePiasters?: number;
  extraStoreFeePiasters?: number;
  description?: string;
}

export interface DeliveryAreasResponse {
  showDeliveryFeeBeforeCart: boolean;
  areas: DeliveryAreaItem[];
}

export interface Address {
  id: number;
  userId: number;
  areaId: number;
  zoneId?: number | null;
  zoneName?: string | null;
  areaMatchType?: DeliveryAreaMatchType | null;
  areaDistanceMeters?: number | null;
  isSupported?: boolean;
  label: string;
  street: string;
  building: string | null;
  floor: string | null;
  apartment: string | null;
  landmark: string | null;
  phone: string;
  secondaryPhone: string | null;
  lat: number;
  lng: number;
  isDefault: boolean;
  createdAt: string;
}

export interface AddressWithArea extends Address {
  areaName: string;
}

export interface AddressListResponse {
  addresses: AddressWithArea[];
}

export interface AddressResponse {
  address: Address;
}

export interface MessageResponse {
  message: string;
}

export interface CustomerProfile {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  avatarUrl: string | null;
  createdAt: string;
  hasPassword: boolean;
  unpaidDebtPiasters: number;
  ordersCount: number;
}

export interface CustomerProfileResponse {
  customer: CustomerProfile;
}

export interface EmailChangeRequestedResponse {
  message: string;
  expiresInSeconds: number;
}

export interface UpdateCustomerProfilePayload {
  name?: string;
  phone?: string;
  avatar?: { uri: string; name: string; type: string } | null;
}

export interface UpdatePasswordPayload {
  currentPassword?: string;
  newPassword: string;
}

export interface UpdatePasswordResponse {
  message: string;
  requiresRelogin: boolean;
  hasPassword: boolean;
}

export interface CustomerIssue {
  id: number;
  orderId: number;
  orderNumber: string | null;
  orderStopId: number | null;
  issueType: OrderIssueType;
  description: string;
  photoUrl: string | null;
  status: OrderIssueStatus;
  adminReply: string | null;
  repliedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerIssuesResponse {
  issues: CustomerIssue[];
}

export interface CartItem {
  cartItemId: number;
  productId: number;
  variantId: number;
  masterProductId: number | null;
  barcode: string | null;
  productName: string;
  variantLabel: string;
  variantCount: number;
  unitType: UnitType;
  quantity: number;
  notes: string | null;
  unitPricePiasters: number;
  finalUnitPricePiasters: number;
  totalPricePiasters: number;
  isAvailable: boolean;
  unavailableReason: ItemUnavailabilityReason | null;
  unavailableMessage: string | null;
  imageUrl: string | null;
}

export interface CartStoreGroup {
  storeId: number;
  storeName: string;
  categoryId: number;
  isCurrentlyOpen: boolean;
  hasUnavailableItems: boolean;
  subtotalPiasters: number;
  items: CartItem[];
}

export interface DeliveryFeeBreakdown {
  areaId: number | null;
  areaName: string | null;
  zoneId: number | null;
  zoneName: string | null;
  areaMatchType?: DeliveryAreaMatchType | null;
  areaDistanceMeters?: number | null;
  baseDeliveryFeePiasters: number;
  extraStopsFeePiasters: number;
  totalDeliveryFeePiasters: number;
}

export interface CustomerCart {
  cartId: number;
  stores: CartStoreGroup[];
  hasUnavailableItems: boolean;
  stopsCount: number;
  subtotalPiasters: number;
  deliveryCoverageError: string | null;
  deliveryFeeBreakdown: DeliveryFeeBreakdown | null;
  appliedDebtPiasters: number;
  totalCustomerDuePiasters: number;
  estimatedMinutes: number;
  minOrderCheck: {
    enabled: boolean;
    minAmountPiasters: number | null;
    satisfied: boolean;
  };
  maxOrderCheck: {
    enabled: boolean;
    maxAmountPiasters: number | null;
    satisfied: boolean;
  };
}

export interface CartResponse {
  cart: CustomerCart;
}

export interface AddressSnapshot {
  areaId: number;
  areaName: string;
  zoneId: number;
  zoneName: string;
  label: string;
  street: string;
  building?: string | null;
  floor?: string | null;
  apartment?: string | null;
  landmark?: string | null;
  lat: number;
  lng: number;
}

export interface CustomerOrder {
  id: number;
  orderNumber: string;
  displayStatus: CustomerDisplayStatus;
  substitutionPreference: SubstitutionPreference;
  stopsCount: number;
  originalSubtotalPiasters: number;
  subtotalPiasters: number;
  baseDeliveryFeePiasters: number;
  extraStopsFeePiasters: number;
  appliedDebtPiasters: number;
  totalCustomerDuePiasters: number;
  estimatedDeliveryAt: string | null;
  deliveredAt: string | null;
  customerConfirmedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  deliveryZoneId: number;
  deliveryAreaId: number;
  addressSnapshot: AddressSnapshot;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerStop {
  id: number;
  parentOrderId: number;
  storeId: number;
  stopCode: string;
  sequenceOrder: number;
  status: StopStatus;
  originalSubtotalPiasters: number;
  subtotalPiasters: number;
  cancelReason: string | null;
  respondedAt: string | null;
  driverArrivedAt: string | null;
  pickedUpAt: string | null;
  returnedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CheckoutResponse {
  order: CustomerOrder;
  stops: CustomerStop[];
  replayed: boolean;
}

export interface CustomerOrderListItem extends CustomerOrder {
  storeNames: string[];
  itemsCount: number;
}

export interface OrderListResponse {
  orders: CustomerOrderListItem[];
  nextCursor: number | null;
}

export interface CustomerOrderItem {
  id: number;
  orderStopId: number;
  productId: number | null;
  variantId: number | null;
  masterProductIdSnapshot: number | null;
  barcodeSnapshot: string | null;
  productNameSnapshot: string;
  variantLabelSnapshot: string;
  variantCount: number | null;
  unitTypeSnapshot: UnitType;
  quantity: number;
  notes: string | null;
  unitPricePiasters: number;
  finalUnitPricePiasters: number;
  totalPricePiasters: number;
  isRemovedByStore: boolean;
  isSubstituted: boolean;
}

export interface OrderDetailStop extends CustomerStop {
  storeName: string;
  categoryId: number;
  items: CustomerOrderItem[];
}

export interface OrderDetailDriver {
  name: string;
  phone: string | null;
}

export interface OrderDetailResponse {
  order: CustomerOrder & {
    canSelfCancel: boolean;
  };
  stops: OrderDetailStop[];
  driver?: OrderDetailDriver | null;
}

export interface TrackingTimelineEntry {
  displayStatus: CustomerTimelineStatus;
  at: string;
}

export interface TrackingDriver {
  name: string;
  phone: string | null;
  lastPosition: { lat: number; lng: number; updatedAt: string | null } | null;
}

export type TrackingDistanceMode = "stores_range" | "driver_to_customer";

export interface TrackingDistanceRange {
  min: number;
  max: number;
}

export interface TrackingEtaRange {
  min: number;
  max: number;
  bufferMinutes: number;
}

export interface TrackingMetrics {
  distanceMode: TrackingDistanceMode | null;
  distanceMeters: number | null;
  distanceRangeMeters: TrackingDistanceRange | null;
  etaRangeMinutes: TrackingEtaRange | null;
}

export interface OrderTrackingResponse {
  order: {
    id: number;
    orderNumber: string;
    displayStatus: CustomerDisplayStatus;
    estimatedDeliveryAt: string | null;
    destination?: { lat: number; lng: number } | null;
  };
  timeline: TrackingTimelineEntry[];
  driver: TrackingDriver | null;
  trackingMetrics?: TrackingMetrics;
}

export interface DriverLocationUpdatedEvent {
  parentOrderId: number;
  lat: number;
  lng: number;
  distanceMode: TrackingDistanceMode | null;
  distanceMeters: number | null;
  durationSeconds: number | null;
  etaRangeMinutes: TrackingEtaRange | null;
  updatedAt: string;
}

export interface OrderItemDecisionResolvedEvent {
  parentOrderId: number;
  orderNumber: string;
  itemName: string;
  outcome: "substituted" | "refunded";
  chargedUnitPricePiasters: number;
  quantity: number;
}

export interface ReorderAddedLine {
  variantId: number;
  productId: number;
  productName: string;
  variantLabel: string;
  storeId: number;
  storeName: string;
  quantity: number;
}

export interface ReorderSkippedLine {
  variantId: number | null;
  productName: string;
  variantLabel: string;
  storeId: number;
  storeName: string | null;
  reason: ReorderSkipReason;
  message: string;
}

export interface ReorderResponse {
  cart: CustomerCart;
  added: ReorderAddedLine[];
  skipped: ReorderSkippedLine[];
}

export interface OrderResponse {
  order: CustomerOrder;
}

export interface RateOrderResponse {
  message: string;
  updated: boolean;
}

export interface OrderIssueResponse {
  issue: CustomerIssue;
}

export type OrderIssuesResponse = CustomerIssuesResponse;

export interface AppNotification {
  id: number;
  type: string;
  body: string;
  createdAt: string;
  readAt: string | null;
}

export interface NotificationListResponse {
  notifications: AppNotification[];
  nextCursor: number | null;
  unreadCount: number;
}

export interface NotificationResponse {
  notification: AppNotification;
}

export interface MarkAllReadResponse {
  updated: number;
}

export interface OtpSentResponse {
  message: string;
  expiresInSeconds: number;
}

export interface CustomerAuthUser {
  id: number;
  email: string | null;
  phone: string | null;
  name: string;
  avatarUrl: string | null;
  role: UserRole;
  hasPassword: boolean;
  unpaidDebtPiasters: number;
}

export interface CustomerAuthResponse {
  accessToken: string;
  refreshToken: string;
  isNewUser: boolean;
  user: CustomerAuthUser;
}

export interface RegistrationPendingResponse {
  emailVerified: true;
  isNewUser: true;
  email: string;
  registrationToken: string;
  expiresInSeconds: number;
}

export type VerifyCustomerOtpResponse =
  | (CustomerAuthResponse & { isNewUser: false })
  | RegistrationPendingResponse;

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export type AuthMessageResponse = MessageResponse;

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface HealthResponse {
  status: string;
  brand: string;
}

export type DeliveryAreaMatchType = "direct" | "nearest";

export interface GeoDeliveryAreaPreview {
  id: number;
  name: string;
  displayName: string;
  zoneId: number;
  zoneName: string;
  matchType: DeliveryAreaMatchType;
  distanceMeters: number;
  baseDeliveryFeePiasters?: number;
  extraStoreFeePiasters?: number;
}

export interface ServiceRegionSummary {
  code: string;
  name: string;
}

export interface ServiceCoverageResult {
  supported: boolean;
  region: ServiceRegionSummary | null;
  message: string | null;
}

export interface LocationCheckResponse extends ServiceCoverageResult {
  lat: number;
  lng: number;
  deliveryArea: GeoDeliveryAreaPreview | null;
}

export interface ReverseGeocodeResponse {
  lat: number;
  lng: number;
  resolved: boolean;
  city: string | null;
  addressText: string | null;
  supported: boolean;
  region: ServiceRegionSummary | null;
  coverageMessage: string | null;
  deliveryArea: GeoDeliveryAreaPreview | null;
}

// ---------------------------------------------------------------------------------------------
// Request payloads
// ---------------------------------------------------------------------------------------------

export interface SendOtpPayload {
  email: string;
}

export interface VerifyOtpPayload {
  email: string;
  code: string;
  deviceLabel?: string;
}

export interface CustomerLoginPayload {
  email: string;
  password: string;
  deviceLabel?: string;
}

export interface RegisterCustomerPayload {
  email: string;
  name: string;
  password: string;
  registrationToken: string;
  deviceLabel?: string;
}

export interface GoogleAuthPayload {
  idToken: string;
  deviceLabel?: string;
}

export interface AppleAuthPayload {
  identityToken: string;
  name?: string;
  nonce?: string;
  deviceLabel?: string;
}

export interface DeviceTokenPayload {
  token: string;
  platform: "ios" | "android" | "web";
}

export interface CreateAddressPayload {
  label: string;
  street: string;
  building?: string;
  floor?: string;
  apartment?: string;
  landmark?: string;
  phone: string;
  secondaryPhone?: string | null;
  lat: number;
  lng: number;
  isDefault?: boolean;
}

export type UpdateAddressPayload = Partial<CreateAddressPayload>;

export interface AddCartItemPayload {
  variantId: number;
  quantity: number;
  notes?: string;
}

export interface UpdateCartItemPayload {
  quantity: number;
  notes?: string;
}

export interface CheckoutPayload {
  addressId: number;
  substitutionPreference?: SubstitutionPreference;
  idempotencyKey?: string;
}

export interface RateOrderPayload {
  driverRating?: number;
  driverComment?: string;
  storeRatings?: { orderStopId: number; rating: number }[];
}
