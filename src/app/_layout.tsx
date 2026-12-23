import {
  IBMPlexSansArabic_400Regular,
  IBMPlexSansArabic_500Medium,
  IBMPlexSansArabic_600SemiBold,
  IBMPlexSansArabic_700Bold,
  useFonts,
} from '@expo-google-fonts/ibm-plex-sans-arabic';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useCallback, useEffect, useState } from 'react';
import { I18nManager, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AnimatedSplashOverlay } from '@/components/ui/animated-splash-overlay';
import { FeedbackHost } from '@/components/ui/feedback-host';
import { HeaderBackButton } from '@/components/ui/header-back-button';
import { AuthProvider, useAuth } from '@/contexts/auth-context';
import { usePushRegistration } from '@/hooks/use-push-registration';
import { useTheme } from '@/hooks/use-theme';
import { colors, fontFamily } from '@/theme/tokens';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 0, fade: false });

if (!I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
}

const navigationLightTheme = {
  ...DefaultTheme,
  dark: false,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.brand.secondary,
    background: colors.surface.default,
    card: colors.surface.raised,
    text: colors.text.primary,
    border: colors.border.default,
    notification: colors.status.danger,
  },
};

function AppNavigator() {
  const { isHydrated } = useAuth();
  const currentTheme = useTheme();
  usePushRegistration();

  const [fontsLoaded, fontError] = useFonts({
    IBMPlexSansArabic_400Regular,
    IBMPlexSansArabic_500Medium,
    IBMPlexSansArabic_600SemiBold,
    IBMPlexSansArabic_700Bold,
  });
  const [splashDone, setSplashDone] = useState(false);

  const fontsReady = fontsLoaded || Boolean(fontError);
  const isAppReady = fontsReady && isHydrated;

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(currentTheme.colors.surface.default);
  }, [currentTheme.colors.surface.default]);

  const handleSplashReadyToReveal = useCallback(() => {
    void SplashScreen.hideAsync();
  }, []);

  const handleSplashFinish = useCallback(() => {
    setSplashDone(true);
  }, []);

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: currentTheme.colors.surface.default },
      ]}>
      <StatusBar style="dark" />
      {isAppReady ? (
        <Stack
          screenOptions={{
            headerBackVisible: false,
            headerLeft: () => <HeaderBackButton />,
            headerTintColor: currentTheme.colors.text.primary,
            headerStyle: { backgroundColor: currentTheme.colors.surface.raised },
            headerTitleStyle: {
              fontFamily: fontFamily.semibold,
              fontSize: 17,
              color: currentTheme.colors.text.primary,
            },
            contentStyle: { backgroundColor: currentTheme.colors.surface.default },
            headerShadowVisible: false,
          }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)" options={{ headerShown: false, presentation: 'modal' }} />
          <Stack.Screen name="search" options={{ title: 'ابحث عن منتج' }} />
          <Stack.Screen name="view-cart" options={{ title: 'سلة التسوق' }} />
          <Stack.Screen name="store/[id]" options={{ title: 'المتجر' }} />
          <Stack.Screen name="product/[id]" options={{ title: 'تفاصيل المنتج' }} />
          <Stack.Screen name="checkout" options={{ title: 'إتمام الطلب' }} />
          <Stack.Screen name="orders/index" options={{ title: 'طلباتي' }} />
          <Stack.Screen name="orders/[id]/index" options={{ title: 'تفاصيل الطلب' }} />
          <Stack.Screen name="orders/[id]/tracking" options={{ title: 'تتبع الطلب' }} />
          <Stack.Screen name="orders/[id]/rate" options={{ title: 'تقييم الطلب' }} />
          <Stack.Screen name="orders/[id]/report-issue" options={{ title: 'الإبلاغ عن مشكلة' }} />
          <Stack.Screen name="addresses/index" options={{ title: 'عناويني' }} />
          <Stack.Screen name="addresses/form" options={{ title: 'بيانات العنوان' }} />
          <Stack.Screen name="profile/edit" options={{ title: 'تعديل الاسم' }} />
          <Stack.Screen name="profile/change-email" options={{ title: 'تغيير البريد الإلكتروني' }} />
          <Stack.Screen name="issues/index" options={{ title: 'بلاغاتي' }} />
          <Stack.Screen name="notifications" options={{ title: 'الإشعارات' }} />
          <Stack.Screen name="support" options={{ title: 'الدعم والشروط' }} />
        </Stack>
      ) : null}
      {!splashDone ? (
        <AnimatedSplashOverlay
          isAppReady={isAppReady}
          fontsReady={fontsReady}
          onReadyToReveal={handleSplashReadyToReveal}
          onFinish={handleSplashFinish}
        />
      ) : null}
      <FeedbackHost />
    </View>
  );
}

export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            staleTime: 30 * 1000,
          },
        },
      })
  );

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ThemeProvider value={navigationLightTheme}>
            <AppNavigator />
          </ThemeProvider>
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    direction: 'rtl',
  },
});
