import { z } from 'zod';

import { APP_STRINGS } from '@/constants/strings';
import { normalizeDigits } from '@/utils/digits';

export const EGYPT_PHONE_REGEX = /^01[0125][0-9]{8}$/;

export const loginSchema = z.object({
  email: z.string().trim().email(APP_STRINGS.auth.invalidEmail).max(160, APP_STRINGS.auth.invalidEmail),
});
export type LoginFormValues = z.infer<typeof loginSchema>;

export const passwordLoginSchema = z.object({
  email: z.string().trim().email(APP_STRINGS.auth.invalidEmail).max(160, APP_STRINGS.auth.invalidEmail),
  password: z
    .string()
    .min(6, APP_STRINGS.auth.invalidPasswordLength)
    .max(100, APP_STRINGS.auth.invalidPasswordLength),
});
export type PasswordLoginFormValues = z.infer<typeof passwordLoginSchema>;

export const otpSchema = z.object({
  code: z
    .string()
    .trim()
    .transform(normalizeDigits)
    .pipe(z.string().regex(/^\d{6}$/, APP_STRINGS.auth.invalidOtp)),
});
export type OtpFormValues = z.infer<typeof otpSchema>;

export const completeRegistrationSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, APP_STRINGS.auth.invalidNameLength)
      .max(120, APP_STRINGS.auth.invalidNameLength),
    password: z
      .string()
      .min(6, APP_STRINGS.auth.invalidPasswordLength)
      .max(100, APP_STRINGS.auth.invalidPasswordLength),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: APP_STRINGS.auth.passwordsMismatch,
    path: ['confirmPassword'],
  });
export type CompleteRegistrationFormValues = z.infer<typeof completeRegistrationSchema>;

export const addressFormSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, APP_STRINGS.common.requiredField)
    .max(60, 'الحد الأقصى لتسمية العنوان 60 حرفًا.'),
  street: z
    .string()
    .trim()
    .min(2, APP_STRINGS.addresses.streetMinError)
    .max(255, 'الحد الأقصى للحي والشارع 255 حرفًا.'),
  building: z.string().trim().max(60, 'الحد الأقصى 60 حرفًا.'),
  floor: z.string().trim().max(20, 'الحد الأقصى 20 حرفًا.'),
  apartment: z.string().trim().max(20, 'الحد الأقصى 20 حرفًا.'),
  phone: z
    .string()
    .trim()
    .transform(normalizeDigits)
    .pipe(z.string().regex(EGYPT_PHONE_REGEX, APP_STRINGS.auth.invalidPhone)),
  secondaryPhone: z
    .string()
    .trim()
    .transform(normalizeDigits)
    .refine(
      (val) => val === '' || EGYPT_PHONE_REGEX.test(val),
      APP_STRINGS.auth.invalidPhone
    ),
  lat: z
    .string()
    .trim()
    .transform(normalizeDigits)
    .refine((val) => val !== '' && Number.isFinite(Number(val)), 'إحداثيات العرض غير صالحة.'),
  lng: z
    .string()
    .trim()
    .transform(normalizeDigits)
    .refine((val) => val !== '' && Number.isFinite(Number(val)), 'إحداثيات الطول غير صالحة.'),
  isDefault: z.boolean(),
});
export type AddressFormValues = z.infer<typeof addressFormSchema>;

export const editProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, APP_STRINGS.auth.invalidNameLength)
    .max(120, APP_STRINGS.auth.invalidNameLength),
  phone: z
    .string()
    .trim()
    .transform(normalizeDigits)
    .refine(
      (val) => val === '' || EGYPT_PHONE_REGEX.test(val),
      APP_STRINGS.auth.invalidPhone
    ),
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
    .transform(normalizeDigits)
    .pipe(z.string().regex(/^\d{6}$/, APP_STRINGS.auth.invalidOtp)),
});
export type ChangeEmailVerifyValues = z.infer<typeof changeEmailVerifySchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, APP_STRINGS.profile.currentPasswordRequired),
    newPassword: z
      .string()
      .min(6, APP_STRINGS.auth.invalidPasswordLength)
      .max(100, APP_STRINGS.auth.invalidPasswordLength),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: APP_STRINGS.auth.passwordsMismatch,
    path: ['confirmPassword'],
  });
export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

export const setPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(6, APP_STRINGS.auth.invalidPasswordLength)
      .max(100, APP_STRINGS.auth.invalidPasswordLength),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: APP_STRINGS.auth.passwordsMismatch,
    path: ['confirmPassword'],
  });
export type SetPasswordFormValues = z.infer<typeof setPasswordSchema>;

export const reportIssueSchema = z.object({
  description: z
    .string()
    .trim()
    .min(5, 'يجب أن يكون وصف المشكلة بين 5 و1000 حرف.')
    .max(1000, 'يجب أن يكون وصف المشكلة بين 5 و1000 حرف.'),
});
export type ReportIssueFormValues = z.infer<typeof reportIssueSchema>;
