import { useRouter } from 'expo-router';
import React from 'react';

import { EmptyState } from '@/components/ui/states';
import { APP_STRINGS } from '@/constants/strings';

interface AuthGateCardProps {
  title?: string;
  subtitle?: string;
}

export function AuthGateCard({
  title = APP_STRINGS.common.loginRequiredTitle,
  subtitle = APP_STRINGS.common.loginRequiredBody,
}: AuthGateCardProps) {
  const { push } = useRouter();
  return (
    <EmptyState
      icon="person-circle-outline"
      title={title}
      subtitle={subtitle}
      actionLabel={APP_STRINGS.common.loginNow}
      onAction={() => push('/(auth)/login')}
    />
  );
}
