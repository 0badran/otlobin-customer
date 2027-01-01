import type { QueryClient } from "@tanstack/react-query";

import { APP_STRINGS } from "@/constants/strings";
import { apiFetchClient, unwrapApiResult } from "@/services/api/client";
import type { GuestCartItem } from "@/stores/app-store";
import { showDialog } from "@/stores/feedback-store";
import { getArabicErrorMessage } from "@/utils/api-errors";

export async function syncGuestCartAndNavigate({
  guestCartItems,
  clearGuestCart,
  queryClient,
  redirect,
  replace,
}: {
  guestCartItems: GuestCartItem[];
  clearGuestCart: () => Promise<void>;
  queryClient: QueryClient;
  redirect?: string;
  replace: (href: "/checkout" | "/(tabs)" | "/(tabs)/cart") => void;
}): Promise<void> {
  const itemsToSync = [...guestCartItems];
  if (itemsToSync.length > 0) {
    const failures: string[] = [];
    for (const item of itemsToSync) {
      try {
        unwrapApiResult(
          await apiFetchClient.POST("/api/v1/cart/items", {
            body: {
              variantId: item.variantId,
              quantity: item.quantity,
              notes: item.notes ?? undefined,
            },
          }),
        );
      } catch (syncErr) {
        failures.push(
          `• ${item.productName}: ${getArabicErrorMessage(syncErr)}`,
        );
      }
    }
    await clearGuestCart();
    await queryClient.invalidateQueries({ queryKey: ["cart"] });

    if (failures.length > 0) {
      showDialog({
        title: APP_STRINGS.appName,
        message: `${APP_STRINGS.cart.guestSyncPartialWarning}\n${failures.join("\n")}`,
        tone: "warning",
        actions: [
          {
            label: APP_STRINGS.common.ok,
            variant: "primary",
            onPress: () => replace("/(tabs)/cart"),
          },
        ],
      });
      return;
    }
  }

  replace(redirect === "/checkout" ? "/checkout" : "/(tabs)");
}
