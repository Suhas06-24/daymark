import AsyncStorage from '@react-native-async-storage/async-storage';
import { isThemePreference } from '../domain/profile';
import type { ThemePreference } from '../domain/types';

export interface OnboardingDraft {
  display_name: string;
  timezone: string;
  appearance: ThemePreference;
}

const keyFor = (userId: string) => `daymark.onboarding.draft.v1.${userId}`;

export async function loadOnboardingDraft(userId: string): Promise<OnboardingDraft | null> {
  const raw = await AsyncStorage.getItem(keyFor(userId));
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<OnboardingDraft>;
    if (typeof value.display_name !== 'string' || typeof value.timezone !== 'string' || !isThemePreference(value.appearance)) {
      await AsyncStorage.removeItem(keyFor(userId));
      return null;
    }
    return { display_name: value.display_name, timezone: value.timezone, appearance: value.appearance };
  } catch {
    await AsyncStorage.removeItem(keyFor(userId));
    return null;
  }
}

export async function saveOnboardingDraft(userId: string, draft: OnboardingDraft): Promise<void> {
  await AsyncStorage.setItem(keyFor(userId), JSON.stringify(draft));
}

export async function clearOnboardingDraft(userId: string): Promise<void> {
  await AsyncStorage.removeItem(keyFor(userId));
}
