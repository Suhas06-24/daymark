import { describe, expect, it } from 'vitest';
import {
  authErrorMessage,
  detectTimezone,
  normalizeEmail,
  parseAuthCallbackUrl,
  passwordStrength,
  validateEmail,
  validateFullName,
  validatePassword,
  validatePasswordConfirmation,
  validateTimezone,
} from '../src/domain/auth';

describe('authentication input validation', () => {
  it('normalizes and validates email addresses', () => {
    expect(normalizeEmail('  Person@Example.com ')).toBe('person@example.com');
    expect(validateEmail('person@example.com')).toBeNull();
    expect(validateEmail('not-an-email')).toMatch(/valid email/);
    expect(validateEmail('')).toMatch(/Enter/);
  });

  it('requires a full name and bounds optional display names', () => {
    expect(validateFullName('  ')).toMatch(/full name/);
    expect(validateFullName('Daymark User')).toBeNull();
    expect(validateFullName('x'.repeat(81))).toMatch(/80/);
  });

  it('validates password length and confirmation without storing a password', () => {
    expect(validatePassword('a'.repeat(7))).toMatch(/at least 8/);
    expect(validatePassword('a'.repeat(8))).toBeNull();
    expect(validatePasswordConfirmation('a'.repeat(8), 'b'.repeat(8))).toMatch(/do not match/);
    expect(validatePasswordConfirmation('a'.repeat(8), 'a'.repeat(8))).toBeNull();
    expect(passwordStrength('a'.repeat(8)).score).toBeGreaterThan(0);
  });

  it('validates IANA time zones and provides a safe detection fallback', () => {
    expect(validateTimezone('Asia/Kolkata')).toBeNull();
    expect(validateTimezone('not a timezone')).toMatch(/valid IANA/);
    expect(validateTimezone('')).toBeNull();
    expect(detectTimezone().length).toBeGreaterThan(0);
  });
});

describe('Daymark authentication callback parsing', () => {
  it('accepts a PKCE code only on the exact callback', () => {
    expect(parseAuthCallbackUrl('daymark://auth/callback?code=code-value')).toEqual({ code: 'code-value', type: undefined, tokenHash: undefined, accessToken: undefined, refreshToken: undefined });
    expect(parseAuthCallbackUrl('https://auth/callback?code=code-value')).toBeNull();
    expect(parseAuthCallbackUrl('daymark://other/callback?code=code-value')).toBeNull();
  });

  it('parses recovery token hashes and legacy implicit fragments', () => {
    expect(parseAuthCallbackUrl('daymark://auth/callback?token_hash=hash-value&type=recovery')).toMatchObject({ tokenHash: 'hash-value', type: 'recovery' });
    expect(parseAuthCallbackUrl('daymark://auth/callback#access_token=access-value&refresh_token=refresh-value&type=recovery')).toMatchObject({ accessToken: 'access-value', refreshToken: 'refresh-value', type: 'recovery' });
  });

  it('rejects malformed, conflicting, and expired links without echoing credentials', () => {
    const conflicting = parseAuthCallbackUrl('daymark://auth/callback?code=code-value&access_token=access-value&refresh_token=refresh-value');
    expect(conflicting?.error).toMatch(/conflicting/);
    expect(conflicting?.error).not.toContain('code-value');
    expect(parseAuthCallbackUrl('daymark://auth/callback?error=access_denied')?.error).toMatch(/invalid or has expired/);
    expect(parseAuthCallbackUrl('daymark://auth/callback?code=')).toMatchObject({ error: expect.stringMatching(/missing/) });
    expect(parseAuthCallbackUrl('daymark://auth/not-callback')?.error).toMatch(/invalid/);
  });

  it('preserves safe recovery or confirmation intent on provider errors', () => {
    expect(parseAuthCallbackUrl('daymark://auth/callback?error=access_denied&type=recovery')).toMatchObject({ type: 'recovery' });
    expect(parseAuthCallbackUrl('daymark://auth/callback?error=access_denied&type=signup')).toMatchObject({ type: 'signup' });
    expect(parseAuthCallbackUrl('daymark://auth/callback?error=access_denied&type=recovery')).not.toHaveProperty('accessToken');
  });

  it('maps rate limits and provider errors to safe copy', () => {
    expect(authErrorMessage({ code: 'over_email_send_rate_limit', status: 429 })).toMatch(/Too many emails/);
    expect(authErrorMessage({ message: 'Invalid login credentials' })).toMatch(/incorrect/);
    expect(authErrorMessage(new Error('sensitive provider detail'))).not.toContain('sensitive provider detail');
  });
});
