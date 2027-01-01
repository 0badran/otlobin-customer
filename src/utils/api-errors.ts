import type { ApiErrorBody } from "@/types/api";

const NETWORK_ERROR_MESSAGE =
  "مفيش اتصال بالإنترنت، اتأكد من الشبكة وجرب تاني";
const DEFAULT_CONNECTION_ERROR_MESSAGE =
  "حصلت مشكلة في الاتصال بالسيرفر، جرب تاني بعد شوية";

function getNonEmptyMessage(value: unknown): string | null {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }
  return null;
}

export function getApiErrorDetails(error: unknown): unknown {
  if (error instanceof ApiClientError) {
    return error.details;
  }
  if (error && typeof error === "object" && "error" in error) {
    return (error as ApiErrorBody).error?.details;
  }
  return undefined;
}

export function getApiFieldErrors(error: unknown): Record<string, string> {
  const details = getApiErrorDetails(error);

  if (!details || typeof details !== "object" || !("fieldErrors" in details)) {
    return {};
  }

  const rawFieldErrors = (details as { fieldErrors?: Record<string, unknown> })
    .fieldErrors;
  if (!rawFieldErrors || typeof rawFieldErrors !== "object") {
    return {};
  }

  const result: Record<string, string> = {};
  for (const [field, messages] of Object.entries(rawFieldErrors)) {
    if (Array.isArray(messages)) {
      const first = getNonEmptyMessage(messages[0]);
      if (first) {
        result[field] = first;
      }
    }
  }
  return result;
}

export function applyApiFieldErrors<TField extends string>(
  error: unknown,
  allowedFields: readonly TField[],
  setFieldError: (field: TField, error: { type: "server"; message: string }) => void,
): boolean {
  const fieldErrors = getApiFieldErrors(error);
  let applied = false;
  for (const field of allowedFields) {
    const message = fieldErrors[field];
    if (message) {
      setFieldError(field, { type: "server", message });
      applied = true;
    }
  }
  return applied;
}

export function getApiFormError(error: unknown): string | null {
  const details = getApiErrorDetails(error);

  if (!details || typeof details !== "object" || !("formErrors" in details)) {
    return null;
  }

  const rawFormErrors = (details as { formErrors?: unknown }).formErrors;
  if (!Array.isArray(rawFormErrors)) {
    return null;
  }

  return getNonEmptyMessage(rawFormErrors[0]);
}

export class ApiClientError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: unknown;

  constructor(
    code: string,
    status: number,
    message: string,
    details?: unknown,
  ) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function getArabicErrorMessage(
  error: unknown,
  fallback = DEFAULT_CONNECTION_ERROR_MESSAGE,
): string {
  if (error instanceof ApiClientError) {
    if (error.code === "VALIDATION_ERROR") {
      const formError = getApiFormError(error);
      if (formError) return formError;

      const firstFieldError = Object.values(getApiFieldErrors(error))[0];
      if (firstFieldError) return firstFieldError;
    }

    const serverMessage = getNonEmptyMessage(error.message);
    if (serverMessage && !/^HTTP \d+$/.test(serverMessage)) {
      return serverMessage;
    }
    return fallback;
  }

  if (error && typeof error === "object" && "error" in error) {
    const body = error as ApiErrorBody;
    if (body.error?.code === "VALIDATION_ERROR") {
      const formError = getApiFormError(body);
      if (formError) return formError;

      const firstFieldError = Object.values(getApiFieldErrors(body))[0];
      if (firstFieldError) return firstFieldError;
    }

    const serverMessage = getNonEmptyMessage(body.error?.message);
    if (serverMessage) {
      return serverMessage;
    }
  }

  if (error instanceof Error && error.message === "Network request failed") {
    return NETWORK_ERROR_MESSAGE;
  }

  return fallback;
}
