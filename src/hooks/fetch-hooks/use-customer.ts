import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/contexts/auth-context";
import { queryKeys } from "@/hooks/fetch-hooks/query-keys";
import { apiRequest } from "@/services/api/client";
import type {
  AddressListResponse,
  AddressResponse,
  CreateAddressPayload,
  CustomerIssuesResponse,
  CustomerProfileResponse,
  EmailChangeRequestedResponse,
  MessageResponse,
  UpdateAddressPayload,
  UpdateCustomerProfilePayload,
  UpdatePasswordPayload,
  UpdatePasswordResponse,
} from "@/types/api/otlobin";

export function useCustomerMe() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: () => apiRequest<CustomerProfileResponse>("/api/v1/customer/me"),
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
    mutationFn: (password?: string) =>
      apiRequest<MessageResponse>("/api/v1/customer/me", {
        method: "DELETE",
        body: password !== undefined ? { password } : undefined,
      }),
    onSuccess: async () => {
      await clearSession();
    },
  });
}

export function useRequestEmailChange() {
  return useMutation({
    mutationFn: (email: string) =>
      apiRequest<EmailChangeRequestedResponse>(
        "/api/v1/customer/me/email/request",
        {
          method: "POST",
          body: { email },
        },
      ),
  });
}

export function useVerifyEmailChange() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { email: string; code: string }) =>
      apiRequest<CustomerProfileResponse>("/api/v1/customer/me/email/verify", {
        method: "POST",
        body: payload,
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.me, data);
    },
  });
}

export function useUpdatePassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdatePasswordPayload) =>
      apiRequest<UpdatePasswordResponse>("/api/v1/customer/me/password", {
        method: "PATCH",
        body: payload,
      }),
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
    queryFn: () =>
      apiRequest<AddressListResponse>("/api/v1/customer/addresses"),
    enabled: isAuthenticated,
  });
}

export function useCreateAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateAddressPayload) =>
      apiRequest<AddressResponse>("/api/v1/customer/addresses", {
        method: "POST",
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.addresses });
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useUpdateAddress(addressId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateAddressPayload) =>
      apiRequest<AddressResponse>(`/api/v1/customer/addresses/${addressId}`, {
        method: "PATCH",
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.addresses });
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useSetDefaultAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (addressId: number) =>
      apiRequest<AddressResponse>(`/api/v1/customer/addresses/${addressId}`, {
        method: "PATCH",
        body: { isDefault: true },
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.addresses });
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useDeleteAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (addressId: number) =>
      apiRequest<MessageResponse>(`/api/v1/customer/addresses/${addressId}`, {
        method: "DELETE",
      }),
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
    queryFn: () =>
      apiRequest<CustomerIssuesResponse>("/api/v1/customer/issues"),
    enabled: isAuthenticated,
  });
}
