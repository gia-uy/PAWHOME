export type AuthLinkTokenState =
  | { status: "ready"; token: string }
  | { status: "missing" | "invalid"; token: null };

/** Treat link tokens as opaque values. Only the backend can validate them. */
export function parseAuthLinkToken(values: readonly string[]): AuthLinkTokenState {
  if (values.length === 0) return { status: "missing", token: null };
  if (values.length !== 1 || !values[0].trim()) return { status: "invalid", token: null };
  return { status: "ready", token: values[0] };
}

// Keep the handover interface of Verify Email intact.
export type VerificationTokenState = AuthLinkTokenState;
export const parseVerificationToken = parseAuthLinkToken;

export const RESEND_COOLDOWN_MS = 60_000;

export function remainingCooldownSeconds(deadline: number, now: number): number {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}
