import type { ThemePreference } from './types';

export interface Profile {
  id: string;
  created_at: string;
  updated_at: string;
  display_name: string | null;
  timezone: string | null;
  appearance: ThemePreference;
  onboarding_completed_at: string | null;
}

export interface ProfileInput {
  display_name: string | null;
  timezone: string | null;
  appearance: ThemePreference;
}

export interface ProfileWrite extends ProfileInput {
  updated_at: string;
  onboarding_completed_at?: string;
}

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

export function cleanProfileValue(value: string | null): string | null {
  const cleaned = value?.trim() ?? '';
  return cleaned || null;
}

/**
 * Build a profile write without an id. The database default auth.uid() owns
 * new rows, and updated_at is always supplied explicitly by the application.
 */
export function makeProfileWrite(
  input: ProfileInput,
  completeOnboarding: boolean,
  now: Date = new Date(),
): ProfileWrite {
  const timestamp = now.toISOString();
  return {
    display_name: cleanProfileValue(input.display_name),
    timezone: cleanProfileValue(input.timezone),
    appearance: input.appearance,
    updated_at: timestamp,
    ...(completeOnboarding ? { onboarding_completed_at: timestamp } : {}),
  };
}
