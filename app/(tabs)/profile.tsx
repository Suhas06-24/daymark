import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { detectTimezone, validateDisplayName, validateTimezone } from '../../src/domain/auth';
import type { ThemePreference } from '../../src/domain/types';
import {
  AppearancePicker,
  AuthLayout,
  DaymarkButton,
  DaymarkField,
  FieldLabel,
  StatusMessage,
} from '../../src/components/auth-ui';
import { useAuth } from '../../src/state/AuthContext';
import { useProfile } from '../../src/state/ProfileContext';

export default function ProfileScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { profile, error: profileError, refreshProfile, saveProfile } = useProfile();
  const [displayName, setDisplayName] = useState('');
  const [timezone, setTimezone] = useState(detectTimezone());
  const [appearance, setAppearance] = useState<ThemePreference>('system');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ displayName?: string; timezone?: string }>({});

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name ?? '');
    setTimezone(profile.timezone ?? detectTimezone());
    setAppearance(profile.appearance);
  }, [profile?.id, profile?.display_name, profile?.timezone, profile?.appearance]);

  async function handleSave() {
    const displayNameError = validateDisplayName(displayName) ?? undefined;
    const timezoneError = validateTimezone(timezone) ?? undefined;
    setFieldErrors({ displayName: displayNameError, timezone: timezoneError });
    setError(null);
    setSaved(false);
    if (displayNameError || timezoneError) return;
    setBusy(true);
    try {
      await saveProfile({
        display_name: displayName.trim() || null,
        timezone: timezone.trim() || null,
        appearance,
      });
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your profile could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Your profile"
      eyebrow="Preferences"
      subtitle="Keep only the details that make Daymark yours."
      back
      onBack={() => router.replace('/dashboard')}
    >
      {profileError ? <StatusMessage message={profileError} tone="error" /> : null}
      {profileError ? <DaymarkButton label="Try again" variant="secondary" onPress={() => void refreshProfile()} /> : null}
      {profile ? (
        <>
          <DaymarkField
            label="Email"
            value={user?.email ?? ''}
            onChangeText={() => undefined}
            editable={false}
            hint="Your sign-in email is managed by Supabase Auth."
          />
          <DaymarkField
            label="Display name (optional)"
            value={displayName}
            onChangeText={(value) => {
              setDisplayName(value);
              setSaved(false);
            }}
            placeholder="How should we greet you?"
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            error={fieldErrors.displayName}
          />
          <DaymarkField
            label="Time zone"
            value={timezone}
            onChangeText={(value) => {
              setTimezone(value);
              setSaved(false);
            }}
            placeholder="Asia/Kolkata"
            autoCapitalize="none"
            autoComplete="off"
            error={fieldErrors.timezone}
            hint="Detected from your device where possible. Use an IANA name such as Asia/Kolkata."
          />
          <FieldLabel>Appearance</FieldLabel>
          <AppearancePicker value={appearance} onChange={(value) => {
            setAppearance(value);
            setSaved(false);
          }} />
          {error ? <StatusMessage message={error} tone="error" /> : null}
          {saved ? <StatusMessage message="Your profile and appearance preference are saved." tone="success" /> : null}
          <DaymarkButton label="Save changes" loading={busy} onPress={handleSave} />
        </>
      ) : !profileError ? <StatusMessage message="Your profile is not available yet." /> : null}
    </AuthLayout>
  );
}
