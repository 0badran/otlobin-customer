/**
 * Ephemeral in-memory storage for the short-lived `registrationToken` returned
 * by `POST /api/v1/auth/customer/verify-otp` when `isNewUser === true`.
 *
 * Intentionally NOT persisted to SecureStore / localStorage and cleared as
 * soon as registration completes or the user leaves the flow.
 */
export interface PendingRegistration {
  email: string;
  registrationToken: string;
}

let pendingRegistration: PendingRegistration | null = null;

export function setPendingRegistration(data: PendingRegistration): void {
  pendingRegistration = data;
}

export function getPendingRegistration(): PendingRegistration | null {
  return pendingRegistration;
}

export function clearPendingRegistration(): void {
  pendingRegistration = null;
}
