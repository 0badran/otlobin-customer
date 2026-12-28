import { NativeTabs } from "expo-router/native-tabs";
import { APP_STRINGS } from "@/constants/strings";
import { useCartItemsCount } from "@/hooks/fetch-hooks/use-cart";
import { useResponsive } from "@/hooks/use-responsive";
import { useTheme } from "@/hooks/use-theme";

export const unstable_settings = {
  anchor: "index",
};

export default function TabsLayout() {
  const { colors } = useTheme();
  const { useTopNav } = useResponsive();
  const totalItems = useCartItemsCount();

  return (
    <NativeTabs
      hidden={useTopNav}
      disableHiddenAnimation
      sidebarAdaptable={false}
      backgroundColor={colors.surface.raised}
      indicatorColor={colors.brand.primarySoft}
      badgeBackgroundColor={colors.brand.primary}
      iconColor={{
        selected: colors.brand.primary,
        default: colors.text.muted,
      }}
      labelStyle={{
        selected: { color: colors.brand.primary },
        default: { color: colors.text.muted },
      }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>
          {APP_STRINGS.tabs.home}
        </NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "house", selected: "house.fill" }}
          md="home"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="stores">
        <NativeTabs.Trigger.Label>
          {APP_STRINGS.tabs.stores}
        </NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "storefront", selected: "storefront.fill" }}
          md="storefront"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="cart">
        <NativeTabs.Trigger.Label>
          {APP_STRINGS.tabs.cart}
        </NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "cart", selected: "cart.fill" }}
          md="shopping_cart"
        />
        {totalItems > 0 ? (
          <NativeTabs.Trigger.Badge
            selectedBackgroundColor={colors.brand.primary}
          >
            {String(totalItems)}
          </NativeTabs.Trigger.Badge>
        ) : null}
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>
          {APP_STRINGS.tabs.profile}
        </NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "person", selected: "person.fill" }}
          md="person"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
