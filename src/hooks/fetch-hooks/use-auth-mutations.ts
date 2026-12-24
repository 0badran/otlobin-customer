import { useMutation } from '@tanstack/react-query';

import { useAuth } from '@/contexts/auth-context';
import { apiRequest } from '@/services/api/client';
import type {
  AppleAuthPayload,
  AuthMessageResponse,
  CustomerAuthResponse,
  CustomerLoginPayload,
  DeviceTokenPayload,
  GoogleAuthPayload,
  OtpSentResponse,
  RegisterCustomerPayload,
  SendOtpPayload,
  VerifyCustomerOtpResponse,
  VerifyOtpPayload,
} from '@/types/api/otlobin';
import { tokenStorage } from '@/utils/token-storage';

export function useCustomerLogin() {
  const { signIn } = useAuth();
  return useMutation({
    mutationFn: (payload: CustomerLoginPayload) =>
      apiRequest<CustomerAuthResponse>('/api/v1/auth/customer/login', {
        method: 'POST',
        body: payload,
        auth: false,
      }),
    onSuccess: async (data) => {
      await signIn(data);
    },
  });
}

export function useSendOtp() {
  return useMutation({
    mutationFn: (payload: SendOtpPayload) =>
      apiRequest<OtpSentResponse>('/api/v1/auth/customer/send-otp', {
        method: 'POST',
        body: payload,
        auth: false,
      }),
  });
}

export function useVerifyOtp() {
  const { signIn } = useAuth();
  return useMutation({
    mutationFn: (payload: VerifyOtpPayload) =>
      apiRequest<VerifyCustomerOtpResponse>('/api/v1/auth/customer/verify-otp', {
        method: 'POST',
        body: payload,
        auth: false,
      }),
    onSuccess: async (data) => {
      if (!data.isNewUser) {
        await signIn(data);
      }
    },
  });
}

export function useRegisterCustomer() {
  const { signIn } = useAuth();
  return useMutation({
    mutationFn: (payload: RegisterCustomerPayload) =>
      apiRequest<CustomerAuthResponse>('/api/v1/auth/customer/register', {
        method: 'POST',
        body: payload,
        auth: false,
      }),
    onSuccess: async (data) => {
      await signIn(data);
    },
  });
}

export function useGoogleSignIn() {
  const { signIn } = useAuth();
  return useMutation({
    mutationFn: (payload: GoogleAuthPayload) =>
      apiRequest<CustomerAuthResponse>('/api/v1/auth/customer/google', {
        method: 'POST',
        body: payload,
        auth: false,
      }),
    onSuccess: async (data) => {
      await signIn(data);
    },
  });
}

export function useAppleSignIn() {
  const { signIn } = useAuth();
  return useMutation({
    mutationFn: (payload: AppleAuthPayload) =>
      apiRequest<CustomerAuthResponse>('/api/v1/auth/customer/apple', {
        method: 'POST',
        body: payload,
        auth: false,
      }),
    onSuccess: async (data) => {
      await signIn(data);
    },
  });
}

export function useRegisterDeviceToken() {
  return useMutation({
    mutationFn: async (payload: DeviceTokenPayload) => {
      const res = await apiRequest<AuthMessageResponse>('/api/v1/auth/device-tokens', {
        method: 'POST',
        body: payload,
      });
      await tokenStorage.setDeviceToken(payload.token);
      return res;
    },
  });
}

export function useDeactivateDeviceToken() {
  return useMutation({
    mutationFn: async (token: string) => {
      const res = await apiRequest<AuthMessageResponse>('/api/v1/auth/device-tokens', {
        method: 'DELETE',
        body: { token },
      });
      await tokenStorage.clearDeviceToken();
      return res;
    },
  });
}

export function useLogout() {
  const { clearSession } = useAuth();
  return useMutation({
    mutationFn: async () => {
      try {
        const deviceToken = await tokenStorage.getDeviceToken();
        if (deviceToken) {
          await apiRequest<AuthMessageResponse>('/api/v1/auth/device-tokens', {
            method: 'DELETE',
            body: { token: deviceToken },
          }).catch(() => undefined);
          await tokenStorage.clearDeviceToken();
        }
        return await apiRequest<AuthMessageResponse>('/api/v1/auth/logout', {
          method: 'POST',
        });
      } finally {
        await clearSession();
      }
    },
  });
}
