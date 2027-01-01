/**
 * EngZz Customer API types derived directly from the auto-generated OpenAPI schema
 * (`src/types/api.generated.d.ts` via `pnpm api:gen`).
 *
 * Non-HTTP Socket.IO event payloads are defined at the bottom of this file.
 */
import type { components, operations } from "@/types/api.generated";

type JsonResponse<
  Op extends keyof operations,
  Status extends keyof operations[Op]["responses"] = 200 extends keyof operations[Op]["responses"]
    ? 200
    : never,
> = operations[Op]["responses"][Status] extends {
  content: { "application/json": infer T };
}
  ? T
  : never;

type JsonRequestBody<Op extends keyof operations> =
  operations[Op] extends {
    requestBody?: { content: { "application/json": infer T } };
  }
    ? T
    : operations[Op] extends {
          requestBody: { content: { "application/json": infer T } };
        }
      ? T
      : never;

// ---------------------------------------------------------------------------------------------
// Responses derived from OpenAPI operations
// ---------------------------------------------------------------------------------------------

export type HealthResponse = JsonResponse<"getHealth", 200>;
export type AppSettingsResponse = JsonResponse<"getAppSettings", 200>;
export type AppSettings = AppSettingsResponse;

export type DeliveryAreasResponse = JsonResponse<"getCustomerDeliveryAreas", 200>;
export type DeliveryAreaItem = DeliveryAreasResponse["areas"][number];

export type CategoriesResponse = JsonResponse<"getCustomerCategories", 200>;
export type StoreCategory = CategoriesResponse["categories"][number];

export type BannersResponse = JsonResponse<"getCustomerBanners", 200>;
export type HomeBanner = BannersResponse["banners"][number];

export type FeaturedProductsResponse = JsonResponse<"getCustomerProductsFeatured", 200>;
export type FeaturedProductItem = FeaturedProductsResponse["products"][number];

export type HomeFeedResponse = JsonResponse<"getCustomerHome", 200>;
export type HomeCategory = HomeFeedResponse["categories"][number];
export type DeliveryTimeInfo = HomeFeedResponse["deliveryTime"];
export type DeliveryTimeSource = DeliveryTimeInfo["source"];

export type StoreListResponse = JsonResponse<"getCustomerStores", 200>;
export type StoreListItem = StoreListResponse["stores"][number];

export type StoreDetailResponse = JsonResponse<"getCustomerStoresById", 200>;
export type StoreDetail = StoreDetailResponse["store"];
export type WorkingHour = StoreDetail["workingHours"][number];

export type StoreProductsResponse = JsonResponse<"getCustomerStoresByIdProducts", 200>;
export type StoreSummaryForProducts = StoreProductsResponse["store"];
export type StoreSubCategory = StoreProductsResponse["subCategories"][number];
export type CatalogProduct = StoreProductsResponse["products"][number];
export type CatalogVariant = CatalogProduct["variants"][number];

export type ProductSearchResponse = JsonResponse<"getCustomerProductsSearch", 200>;
export type ProductSearchResult = ProductSearchResponse["results"][number];

export type ProductDetailResponse = JsonResponse<"getCustomerProductsById", 200>;
export type StoreSummaryForProduct = ProductDetailResponse["store"];

export type AddressListResponse = JsonResponse<"getCustomerAddresses", 200>;
export type AddressWithArea = AddressListResponse["addresses"][number];
export type AddressResponse = JsonResponse<"postCustomerAddresses", 201>;
export type Address = AddressResponse["address"];

export type CustomerProfileResponse = JsonResponse<"getCustomerMe", 200>;
export type CustomerProfile = CustomerProfileResponse["customer"];

export type EmailChangeRequestedResponse = JsonResponse<"postCustomerMeEmailRequest", 200>;
export type UpdatePasswordResponse = JsonResponse<"patchCustomerMePassword", 200>;

export type CustomerIssuesResponse = JsonResponse<"getCustomerIssues", 200>;
export type CustomerIssue = CustomerIssuesResponse["issues"][number];

export type CartResponse = JsonResponse<"getCart", 200>;
export type CustomerCart = CartResponse["cart"];
export type CartStoreGroup = CustomerCart["stores"][number];
export type CartItem = CartStoreGroup["items"][number];
export type DeliveryFeeBreakdown = NonNullable<CustomerCart["deliveryFeeBreakdown"]>;

export type CheckoutResponse = JsonResponse<"postOrdersCheckout", 201>;
export type CustomerOrder = CheckoutResponse["order"];
export type CustomerStop = CheckoutResponse["stops"][number];
export type AddressSnapshot = CustomerOrder["addressSnapshot"];

export type OrderListResponse = JsonResponse<"getOrders", 200>;
export type CustomerOrderListItem = OrderListResponse["orders"][number];

export type OrderDetailResponse = JsonResponse<"getOrdersById", 200>;
export type OrderDetailStop = OrderDetailResponse["stops"][number];
export type CustomerOrderItem = OrderDetailStop["items"][number];
export type OrderDetailDriver = NonNullable<OrderDetailResponse["driver"]>;

export type OrderTrackingResponse = JsonResponse<"getOrdersByIdTracking", 200>;
export type TrackingTimelineEntry = OrderTrackingResponse["timeline"][number];
export type TrackingDriver = NonNullable<OrderTrackingResponse["driver"]>;
export type TrackingMetrics = NonNullable<OrderTrackingResponse["trackingMetrics"]>;
export type TrackingDistanceMode = NonNullable<TrackingMetrics["distanceMode"]>;
export type TrackingDistanceRange = NonNullable<TrackingMetrics["distanceRangeMeters"]>;
export type TrackingEtaRange = NonNullable<TrackingMetrics["etaRangeMinutes"]>;

export type OrderResponse = JsonResponse<"postOrdersByIdCancel", 200>;
export type ReorderResponse = JsonResponse<"postOrdersByIdReorder", 200>;
export type ReorderAddedLine = ReorderResponse["added"][number];
export type ReorderSkippedLine = ReorderResponse["skipped"][number];

export type RateOrderResponse = JsonResponse<"postOrdersByIdRate", 200>;
export type OrderIssueResponse = JsonResponse<"postOrdersByIdIssues", 201>;
export type OrderIssuesResponse = JsonResponse<"getOrdersByIdIssues", 200>;

export type NotificationListResponse = JsonResponse<"getNotifications", 200>;
export type AppNotification = NotificationListResponse["notifications"][number];
export type NotificationResponse = JsonResponse<"postNotificationsByIdRead", 200>;
export type MarkAllReadResponse = JsonResponse<"postNotificationsReadAll", 200>;

export type OtpSentResponse = JsonResponse<"postAuthCustomerSendOtp", 200>;
export type CustomerAuthResponse = JsonResponse<"postAuthCustomerLogin", 200>;
export type CustomerAuthUser = CustomerAuthResponse["user"];
export type VerifyCustomerOtpResponse = JsonResponse<"postAuthCustomerVerifyOtp", 200>;
export type RegistrationPendingResponse = Extract<
  VerifyCustomerOtpResponse,
  { emailVerified: true }
>;
export type TokenPair = JsonResponse<"postAuthRefresh", 200>;
export type MessageResponse = JsonResponse<"postAuthLogout", 200>;
export type AuthMessageResponse = MessageResponse;

export type LocationCheckResponse = JsonResponse<"getGeoCheck", 200>;
export type ReverseGeocodeResponse = JsonResponse<"getGeoReverse", 200>;
export type GeoDeliveryAreaPreview = NonNullable<LocationCheckResponse["deliveryArea"]>;
export type DeliveryAreaMatchType = GeoDeliveryAreaPreview["matchType"];
export type ServiceRegionSummary = NonNullable<LocationCheckResponse["region"]>;
export type ServiceCoverageResult = NonNullable<HomeFeedResponse["serviceCoverage"]>;

export type ApiErrorBody = components["schemas"]["ErrorResponse"];

// ---------------------------------------------------------------------------------------------
// Domain enums / unions derived from OpenAPI schemas
// ---------------------------------------------------------------------------------------------

export type UserRole = CustomerAuthUser["role"];
export type UnitType = CatalogProduct["unitType"];
export type DiscountType = CatalogVariant["discountType"];
export type CustomerDisplayStatus = CustomerOrder["displayStatus"];
export type CustomerTimelineStatus = TrackingTimelineEntry["displayStatus"];
export type CustomerOrderFilter = NonNullable<
  NonNullable<operations["getOrders"]["parameters"]["query"]>["status"]
>;
export type StopStatus = CustomerStop["status"];
export type SubstitutionPreference = CustomerOrder["substitutionPreference"];
export type OrderIssueType = CustomerIssue["issueType"];
export type OrderIssueStatus = CustomerIssue["status"];
export type ItemUnavailabilityReason = NonNullable<CartItem["unavailableReason"]>;
export type ReorderSkipReason = ReorderSkippedLine["reason"];

// ---------------------------------------------------------------------------------------------
// Request payloads derived from OpenAPI operations
// ---------------------------------------------------------------------------------------------

export type SendOtpPayload = JsonRequestBody<"postAuthCustomerSendOtp">;
export type VerifyOtpPayload = JsonRequestBody<"postAuthCustomerVerifyOtp">;
export type CustomerLoginPayload = JsonRequestBody<"postAuthCustomerLogin">;
export type RegisterCustomerPayload = JsonRequestBody<"postAuthCustomerRegister">;
export type GoogleAuthPayload = JsonRequestBody<"postAuthCustomerGoogle">;
export type AppleAuthPayload = JsonRequestBody<"postAuthCustomerApple">;
export type DeviceTokenPayload = JsonRequestBody<"postAuthDeviceTokens">;
export type CreateAddressPayload = JsonRequestBody<"postCustomerAddresses">;
export type UpdateAddressPayload = JsonRequestBody<"patchCustomerAddressesById">;
export type UpdatePasswordPayload = JsonRequestBody<"patchCustomerMePassword">;
export type AddCartItemPayload = JsonRequestBody<"postCartItems">;
export type UpdateCartItemPayload = JsonRequestBody<"patchCartItemsByItemId">;
export type CheckoutPayload = JsonRequestBody<"postOrdersCheckout">;
export type RateOrderPayload = JsonRequestBody<"postOrdersByIdRate">;

export interface UpdateCustomerProfilePayload {
  name?: string;
  phone?: string;
  avatar?: { uri: string; name: string; type: string } | null;
}

// ---------------------------------------------------------------------------------------------
// Socket.IO realtime events (not represented in OpenAPI HTTP paths)
// ---------------------------------------------------------------------------------------------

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
