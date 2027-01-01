import { useMutation } from "@tanstack/react-query";

import { useAuth } from "@/contexts/auth-context";
import { apiFetchClient, unwrapApiResult } from "@/services/api/client";
import type {
  AppleAuthPayload,
  CustomerLoginPayload,
  DeviceTokenPayload,
  GoogleAuthPayload,
  RegisterCustomerPayload,
  SendOtpPayload,
  VerifyOtpPayload,
} from "@/types/api";
import { tokenStorage } from "@/utils/token-storage";

export function useCustomerLogin() {
  const { signIn } = useAuth();
  return useMutation({
    mutationFn: async (payload: CustomerLoginPayload) =>
      unwrapApiResult(
        await apiFetchClient.POST("/api/v1/auth/customer/login", {
          body: payload,
        }),
      ),
    onSuccess: async (data) => {
      await signIn(data);
    },
  });
}

export function useSendOtp() {
  return useMutation({
    mutationFn: async (payload: SendOtpPayload) =>
      unwrapApiResult(
        await apiFetchClient.POST("/api/v1/auth/customer/send-otp", {
          body: payload,
        }),
      ),
  });
}

export function useVerifyOtp() {
  const { signIn } = useAuth();
  return useMutation({
    mutationFn: async (payload: VerifyOtpPayload) =>
      unwrapApiResult(
        await apiFetchClient.POST("/api/v1/auth/customer/verify-otp", {
          body: payload,
        }),
      ),
    onSuccess: async (data) => {
      if (!("registrationToken" in data)) {
        await signIn(data);
      }
    },
  });
}

export function useRegisterCustomer() {
  const { signIn } = useAuth();
  return useMutation({
    mutationFn: async (payload: RegisterCustomerPayload) =>
      unwrapApiResult(
        await apiFetchClient.POST("/api/v1/auth/customer/register", {
          body: payload,
        }),
      ),
    onSuccess: async (data) => {
      await signIn(data);
    },
  });
}

export function useGoogleSignIn() {
  const { signIn } = useAuth();
  return useMutation({
    mutationFn: async (payload: GoogleAuthPayload) =>
      unwrapApiResult(
        await apiFetchClient.POST("/api/v1/auth/customer/google", {
          body: payload,
        }),
      ),
    onSuccess: async (data) => {
      await signIn(data);
    },
  });
}

export function useAppleSignIn() {
  const { signIn } = useAuth();
  return useMutation({
    mutationFn: async (payload: AppleAuthPayload) =>
      unwrapApiResult(
        await apiFetchClient.POST("/api/v1/auth/customer/apple", {
          body: payload,
        }),
      ),
    onSuccess: async (data) => {
      await signIn(data);
    },
  });
}

export function useRegisterDeviceToken() {
  return useMutation({
    mutationFn: async (payload: DeviceTokenPayload) => {
      const res = unwrapApiResult(
        await apiFetchClient.POST("/api/v1/auth/device-tokens", {
          body: payload,
        }),
      );
      await tokenStorage.setDeviceToken(payload.token);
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
          await apiFetchClient
            .DELETE("/api/v1/auth/device-tokens", {
              body: { token: deviceToken },
            })
            .catch(() => undefined);
          await tokenStorage.clearDeviceToken();
        }
        return unwrapApiResult(await apiFetchClient.POST("/api/v1/auth/logout"));
      } finally {
        await clearSession();
      }
    },
  });
}
