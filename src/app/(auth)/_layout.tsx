import { Stack } from 'expo-router';
import React from 'react';

import { HeaderBackButton } from '@/components/ui/header-back-button';
import { useTheme } from '@/hooks/use-theme';
import { fontFamily } from '@/theme/tokens';

export const unstable_settings = {
  anchor: 'login',
};

export default function AuthLayout() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerBackVisible: false,
        headerLeft: () => <HeaderBackButton />,
        headerTintColor: colors.text.primary,
        headerStyle: { backgroundColor: colors.surface.raised },
        headerTitleStyle: { fontFamily: fontFamily.semibold },
        contentStyle: { backgroundColor: colors.surface.default },
        headerShadowVisible: false,
      }}>
      <Stack.Screen name="login" options={{ headerShown: false, title: 'تسجيل الدخول' }} />
      <Stack.Screen name="otp" options={{ headerShown: false, title: 'رمز التحقق' }} />
      <Stack.Screen name="register" options={{ headerShown: false, title: 'إكمال التسجيل' }} />
    </Stack>
  );
}
