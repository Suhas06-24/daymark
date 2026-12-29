export const AUTH_CALLBACK_URL = 'daymark://auth/callback';
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;

export type AuthCallbackType = 'signup' | 'email' | 'recovery' | 'magiclink';

export interface AuthCallback {
  code?: string;
  tokenHash?: string;
  type?: AuthCallbackType;
  accessToken?: string;
  refreshToken?: string;
  error?: string;
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  guidance: string;
}

const CALLBACK_PATTERN = /^daymark:\/\/auth\/callback\/?(?:\?([^#]*))?(?:#(.*))?$/i;
const AUTH_PATH_PREFIX = /^daymark:\/\/auth\//i;
const INVALID_LINK_MESSAGE = 'This authentication link is invalid or has expired. Request a new link.';

function decodePart(value: string): string | null {
  try {
    return decodeURIComponent(value.replace(/\+/g, ' '));
  } catch {
    return null;
  }
}

function parseParams(input: string): Record<string, string> | null {
  const result: Record<string, string> = {};
  if (!input) return result;
  for (const pair of input.split('&')) {
    if (!pair) continue;
    const separator = pair.indexOf('=');
    const rawKey = separator < 0 ? pair : pair.slice(0, separator);
    const rawValue = separator < 0 ? '' : pair.slice(separator + 1);
    const key = decodePart(rawKey);
    const value = decodePart(rawValue);
    if (!key || value === null || Object.prototype.hasOwnProperty.call(result, key)) return null;
    result[key] = value;
  }
  return result;
}

function callbackType(value: string | undefined): AuthCallbackType | null | undefined {
  if (value === undefined) return undefined;
  return value === 'signup' || value === 'email' || value === 'recovery' || value === 'magiclink'
    ? value
    : null;
}

/**
 * Accept only Daymark's authentication callback. Other application deep links
 * are ignored by the auth handler rather than being treated as credentials.
 */
export function parseAuthCallbackUrl(url: string): AuthCallback | null {
  if (!url || url.length > 8192) return null;
  const match = url.match(CALLBACK_PATTERN);
  if (!match) {
    return AUTH_PATH_PREFIX.test(url) ? { error: INVALID_LINK_MESSAGE } : null;
  }

  const query = parseParams(match[1] ?? '');
  const fragment = parseParams(match[2] ?? '');
  if (!query || !fragment) return { error: INVALID_LINK_MESSAGE };
  const params = { ...query, ...fragment };

  const type = callbackType(params.type);
  const safeType = type ?? undefined;
  if (params.error || params.error_code || params.error_description) {
    return { error: INVALID_LINK_MESSAGE, type: safeType };
  }

  if (type === null) return { error: INVALID_LINK_MESSAGE };

  const code = params.code?.trim();
  const tokenHash = params.token_hash?.trim();
  const accessToken = params.access_token?.trim();
  const refreshToken = params.refresh_token?.trim();
  const hasImplicitToken = Boolean(accessToken || refreshToken);

  if ((code && (tokenHash || hasImplicitToken)) || (tokenHash && hasImplicitToken)) {
    return { error: 'This authentication link contains conflicting credentials. Request a new link.', type: safeType };
  }
  if (hasImplicitToken && (!accessToken || !refreshToken)) {
    return { error: 'This authentication link is incomplete. Request a new link.', type: safeType };
  }
  if (!code && !tokenHash && !hasImplicitToken) {
    return { error: 'This authentication link is missing its verification code. Request a new link.', type: safeType };
  }

  return {
    code: code || undefined,
    tokenHash: tokenHash || undefined,
    type,
    accessToken: accessToken || undefined,
    refreshToken: refreshToken || undefined,
  };
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateEmail(email: string): string | null {
  const value = normalizeEmail(email);
  if (!value) return 'Enter your email address.';
  if (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function validateFullName(name: string): string | null {
  const value = name.trim();
  if (!value) return 'Enter your full name.';
  if (value.length > 80) return 'Keep your full name to 80 characters or fewer.';
  if (/[\u0000-\u001f\u007f]/.test(value)) return 'Your name contains unsupported characters.';
  return null;
}

export function validateDisplayName(name: string): string | null {
  const value = name.trim();
  if (value.length > 80) return 'Keep your display name to 80 characters or fewer.';
  if (/[\u0000-\u001f\u007f]/.test(value)) return 'Your display name contains unsupported characters.';
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'Enter a password.';
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `Keep your password to ${MAX_PASSWORD_LENGTH} characters or fewer.`;
  }
  return null;
}

export function validatePasswordConfirmation(password: string, confirmation: string): string | null {
  if (!confirmation) return 'Confirm your password.';
  return password === confirmation ? null : 'The passwords do not match.';
}

export function passwordStrength(password: string): PasswordStrength {
  if (!password) {
    return { score: 0, label: 'Not set', guidance: `Use at least ${MIN_PASSWORD_LENGTH} characters.` };
  }
  let score = 0;
  if (password.length >= MIN_PASSWORD_LENGTH) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;
  const normalized = Math.min(4, Math.max(1, score)) as PasswordStrength['score'];
  const labels = ['Not set', 'Weak', 'Fair', 'Good', 'Strong'] as const;
  const guidance = normalized >= 3
    ? 'A strong passphrase. Keep it unique to Daymark.'
    : `Use at least ${MIN_PASSWORD_LENGTH} characters; a longer, unique passphrase is best.`;
  return { score: normalized, label: labels[normalized], guidance };
}

export function validateTimezone(timezone: string): string | null {
  const value = timezone.trim();
  if (!value) return null;
  if (value.length > 100) return 'Keep the time zone to 100 characters or fewer.';
  if (typeof Intl === 'undefined' || typeof Intl.DateTimeFormat !== 'function') return null;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value }).format();
    return null;
  } catch {
    return 'Enter a valid IANA time zone, such as Asia/Kolkata or America/New_York.';
  }
}

export function detectTimezone(): string {
  try {
    return new Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

interface AuthErrorLike {
  code?: string;
  status?: number;
  message?: string;
  name?: string;
}

/** Convert provider errors to safe, actionable copy without logging credentials. */
export function authErrorMessage(error: unknown): string {
  const candidate = (error ?? {}) as AuthErrorLike;
  const code = candidate.code ?? '';
  const message = candidate.message ?? '';
  const status = candidate.status;
  const combined = `${code} ${message} ${candidate.name ?? ''}`.toLowerCase();

  if (status === 429 || combined.includes('rate_limit') || combined.includes('over_email_send')) {
    return 'Too many emails were requested. Wait a few minutes before trying again.';
  }
  if (combined.includes('pkce') || combined.includes('code verifier') || combined.includes('code_verifier')) {
    return 'This link was started on another device or the sign-in request expired. Request a new link.';
  }
  if (combined.includes('email not confirmed') || combined.includes('email_not_confirmed')) {
    return 'Confirm your email address before signing in. You can resend the confirmation email.';
  }
  if (combined.includes('invalid login credentials')) {
    return 'The email or password is incorrect. Please try again.';
  }
  if (combined.includes('user already registered') || combined.includes('user_already_exists')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (combined.includes('expired') || combined.includes('otp_expired') || combined.includes('invalid token') || combined.includes('invalid code') || combined.includes('auth session missing')) {
    return INVALID_LINK_MESSAGE;
  }
  if (combined.includes('password') && (combined.includes('at least') || combined.includes('characters'))) {
    return `Use a password with at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (combined.includes('fetch') || combined.includes('network') || combined.includes('timeout')) {
    return 'Daymark could not reach the authentication service. Check your connection and try again.';
  }
  return 'We could not complete that request. Please try again.';
}
