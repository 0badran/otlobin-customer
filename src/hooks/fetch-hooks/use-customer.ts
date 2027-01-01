import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/contexts/auth-context";
import { queryKeys } from "@/hooks/fetch-hooks/query-keys";
import {
  apiFetchClient,
  apiRequest,
  unwrapApiResult,
} from "@/services/api/client";
import type {
  CreateAddressPayload,
  CustomerProfileResponse,
  UpdateAddressPayload,
  UpdateCustomerProfilePayload,
  UpdatePasswordPayload,
} from "@/types/api";

export function useCustomerMe() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: async () =>
      unwrapApiResult(await apiFetchClient.GET("/api/v1/customer/me")),
    enabled: isAuthenticated,
  });
}

export function useUpdateCustomerProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateCustomerProfilePayload) => {
      if (payload.avatar) {
        const formData = new FormData();
        if (payload.name !== undefined) {
          formData.append("name", payload.name);
        }
        if (payload.phone !== undefined) {
          formData.append("phone", payload.phone);
        }
        formData.append("avatar", payload.avatar as unknown as Blob);
        return apiRequest<CustomerProfileResponse>("/api/v1/customer/me", {
          method: "PATCH",
          body: formData,
          isFormData: true,
        });
      }

      const jsonBody: { name?: string; phone?: string } = {};
      if (payload.name !== undefined) {
        jsonBody.name = payload.name;
      }
      if (payload.phone !== undefined) {
        jsonBody.phone = payload.phone;
      }
      return apiRequest<CustomerProfileResponse>("/api/v1/customer/me", {
        method: "PATCH",
        body: jsonBody,
      });
    },
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.me, data);
    },
  });
}

export function useCloseAccount() {
  const { clearSession } = useAuth();
  return useMutation({
    mutationFn: async (password?: string) =>
      unwrapApiResult(
        await apiFetchClient.DELETE("/api/v1/customer/me", {
          body: password !== undefined ? { password } : undefined,
        }),
      ),
    onSuccess: async () => {
      await clearSession();
    },
  });
}

export function useRequestEmailChange() {
  return useMutation({
    mutationFn: async (email: string) =>
      unwrapApiResult(
        await apiFetchClient.POST("/api/v1/customer/me/email/request", {
          body: { email },
        }),
      ),
  });
}

export function useVerifyEmailChange() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { email: string; code: string }) =>
      unwrapApiResult(
        await apiFetchClient.POST("/api/v1/customer/me/email/verify", {
          body: payload,
        }),
      ),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.me, data);
    },
  });
}

export function useUpdatePassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpdatePasswordPayload) =>
      unwrapApiResult(
        await apiFetchClient.PATCH("/api/v1/customer/me/password", {
          body: payload,
        }),
      ),
    onSuccess: (data) => {
      queryClient.setQueryData<CustomerProfileResponse>(
        queryKeys.me,
        (prev) => {
          if (!prev) return prev;
          return {
            customer: {
              ...prev.customer,
              hasPassword: data.hasPassword,
            },
          };
        },
      );
    },
  });
}

export function useAddresses() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.addresses,
    queryFn: async () =>
      unwrapApiResult(await apiFetchClient.GET("/api/v1/customer/addresses")),
    enabled: isAuthenticated,
  });
}

export function useCreateAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateAddressPayload) =>
      unwrapApiResult(
        await apiFetchClient.POST("/api/v1/customer/addresses", {
          body: payload,
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.addresses });
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useUpdateAddress(addressId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpdateAddressPayload) =>
      unwrapApiResult(
        await apiFetchClient.PATCH("/api/v1/customer/addresses/{id}", {
          params: { path: { id: addressId } },
          body: payload,
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.addresses });
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useSetDefaultAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (addressId: number) =>
      unwrapApiResult(
        await apiFetchClient.PATCH("/api/v1/customer/addresses/{id}", {
          params: { path: { id: addressId } },
          body: { isDefault: true },
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.addresses });
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useDeleteAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (addressId: number) =>
      unwrapApiResult(
        await apiFetchClient.DELETE("/api/v1/customer/addresses/{id}", {
          params: { path: { id: addressId } },
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.addresses });
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useCustomerIssues() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.customerIssues,
    queryFn: async () =>
      unwrapApiResult(await apiFetchClient.GET("/api/v1/customer/issues")),
    enabled: isAuthenticated,
  });
}
