import { z } from 'zod';

import { APP_STRINGS } from '@/constants/strings';

export const EGYPT_PHONE_REGEX = /^01[0125][0-9]{8}$/;

export const loginSchema = z.object({
  email: z.string().trim().email(APP_STRINGS.auth.invalidEmail),
});
export type LoginFormValues = z.infer<typeof loginSchema>;

export const otpSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, APP_STRINGS.auth.invalidOtp),
  name: z.string(),
});
export type OtpFormValues = z.infer<typeof otpSchema>;

export const addressFormSchema = z.object({
  label: z.string().trim().min(1, APP_STRINGS.common.requiredField),
  street: z.string().trim().min(1, APP_STRINGS.common.requiredField),
  building: z.string(),
  floor: z.string(),
  apartment: z.string(),
  landmark: z.string(),
  phone: z.string().trim().regex(EGYPT_PHONE_REGEX, APP_STRINGS.auth.invalidPhone),
  secondaryPhone: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || EGYPT_PHONE_REGEX.test(val),
      APP_STRINGS.auth.invalidPhone
    ),
  lat: z
    .string()
    .refine((val) => val.trim() !== '' && Number.isFinite(Number(val)), 'إحداثيات العرض غير صالحة.'),
  lng: z
    .string()
    .refine((val) => val.trim() !== '' && Number.isFinite(Number(val)), 'إحداثيات الطول غير صالحة.'),
  isDefault: z.boolean(),
});
export type AddressFormValues = z.infer<typeof addressFormSchema>;

export const editProfileSchema = z.object({
  name: z.string().trim().min(1, APP_STRINGS.common.requiredField),
});
export type EditProfileFormValues = z.infer<typeof editProfileSchema>;

export const changeEmailRequestSchema = z.object({
  email: z.string().trim().email(APP_STRINGS.auth.invalidEmail),
});
export type ChangeEmailRequestValues = z.infer<typeof changeEmailRequestSchema>;

export const changeEmailVerifySchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, APP_STRINGS.auth.invalidOtp),
});
export type ChangeEmailVerifyValues = z.infer<typeof changeEmailVerifySchema>;

export const reportIssueSchema = z.object({
  description: z
    .string()
    .trim()
    .min(5, 'يجب أن يكون وصف المشكلة بين 5 و1000 حرف.')
    .max(1000, 'يجب أن يكون وصف المشكلة بين 5 و1000 حرف.'),
});
export type ReportIssueFormValues = z.infer<typeof reportIssueSchema>;
