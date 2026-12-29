import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AppearancePicker,
  AuthLayout,
  DaymarkButton,
  DaymarkField,
  FieldLabel,
  StatusMessage,
} from '../../src/components/auth-ui';
import { detectTimezone, validateDisplayName, validateTimezone } from '../../src/domain/auth';
import type { ThemePreference } from '../../src/domain/types';
import { clearOnboardingDraft, loadOnboardingDraft, saveOnboardingDraft } from '../../src/lib/onboardingDraft';
import { useApp } from '../../src/state/AppContext';
import { useAuth } from '../../src/state/AuthContext';
import { useProfile } from '../../src/state/ProfileContext';

export default function OnboardingScreen() {
  const router = useRouter();
  const { colors } = useApp();
  const { user } = useAuth();
  const { profile, error: profileError, refreshProfile, saveProfile } = useProfile();
  const userId = user?.id;
  const [displayName, setDisplayName] = useState('');
  const [timezone, setTimezone] = useState(detectTimezone());
  const [appearance, setAppearance] = useState<ThemePreference>('system');
  const [draftReady, setDraftReady] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ displayName?: string; timezone?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'save' | 'skip' | null>(null);

  useEffect(() => {
    let active = true;
    setDraftReady(false);
    const metadataName = typeof user?.user_metadata.full_name === 'string'
      ? user.user_metadata.full_name
      : '';
    setDisplayName(profile?.display_name ?? metadataName);
    setTimezone(profile?.timezone ?? detectTimezone());
    setAppearance(profile?.appearance ?? 'system');
    if (!userId) {
      setDraftReady(true);
      return () => {
        active = false;
      };
    }
    void loadOnboardingDraft(userId)
      .then((draft) => {
        if (!active || !draft) return;
        setDisplayName(draft.display_name);
        setTimezone(draft.timezone);
        setAppearance(draft.appearance);
      })
      .catch(() => {
        if (active) setDraftError('Your local draft could not be read. You can still finish onboarding.');
      })
      .finally(() => {
        if (active) setDraftReady(true);
      });
    return () => {
      active = false;
    };
  }, [userId, profile]);

  useEffect(() => {
    if (!userId || !draftReady) return;
    void saveOnboardingDraft(userId, { display_name: displayName, timezone, appearance })
      .then(() => setDraftError(null))
      .catch(() => setDraftError('Progress could not be saved on this device. Finish onboarding to save it to your profile.'));
  }, [appearance, displayName, draftReady, timezone, userId]);

  async function handleComplete(skip: boolean) {
    const displayNameError = validateDisplayName(displayName);
    const timezoneError = validateTimezone(timezone);
    setFieldErrors({
      displayName: !skip ? displayNameError ?? undefined : undefined,
      timezone: !skip ? timezoneError ?? undefined : undefined,
    });
    setError(null);
    if (!skip && (displayNameError || timezoneError)) return;

    setBusy(skip ? 'skip' : 'save');
    try {
      await saveProfile({
        display_name: skip && displayNameError ? null : displayName.trim() || null,
        timezone: skip && timezoneError ? null : timezone.trim() || null,
        appearance,
      }, true);
      if (userId) await clearOnboardingDraft(userId).catch(() => undefined);
      router.replace('/');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your preferences could not be saved.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <AuthLayout
      title="Make Daymark yours"
      eyebrow="First-time setup"
      subtitle="A few optional preferences will help your space feel familiar."
      footer={(
        <Text style={[styles.footer, { color: colors.muted }]}>
          You can change these details later in Profile.
        </Text>
      )}
    >
      <View style={[styles.progressCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.progressTitle, { color: colors.text }]}>A quiet start</Text>
        <Text style={[styles.progressBody, { color: colors.muted }]}>
          Nothing here is required for your account to be secure. Skip any detail and finish whenever you’re ready.
        </Text>
      </View>
      {profileError ? <StatusMessage message={profileError} tone="error" /> : null}
      {profileError ? <DaymarkButton label="Retry profile loading" variant="secondary" onPress={() => void refreshProfile()} /> : null}
      <DaymarkField
        label="Display name (optional)"
        value={displayName}
        onChangeText={setDisplayName}
        placeholder="How should we greet you?"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        error={fieldErrors.displayName}
      />
      <DaymarkField
        label="Local time zone"
        value={timezone}
        onChangeText={setTimezone}
        placeholder="Asia/Kolkata"
        autoCapitalize="none"
        autoComplete="off"
        error={fieldErrors.timezone}
        hint="Detected from your device where possible. Confirm or edit the IANA time zone."
      />
      <View style={styles.appearanceField}>
        <FieldLabel>Appearance</FieldLabel>
        <Text style={[styles.help, { color: colors.muted }]}>Choose System to follow your device, or pick Light or Dark.</Text>
        <AppearancePicker value={appearance} onChange={setAppearance} />
      </View>
      {draftError ? <StatusMessage message={draftError} tone="error" /> : null}
      {error ? <StatusMessage message={error} tone="error" /> : null}
      <View style={styles.actions}>
        <DaymarkButton
          label="Continue"
          loading={busy === 'save'}
          disabled={busy !== null}
          onPress={() => void handleComplete(false)}
        />
        <DaymarkButton
          label="Skip for now"
          variant="secondary"
          loading={busy === 'skip'}
          disabled={busy !== null}
          onPress={() => void handleComplete(true)}
        />
      </View>
      <Text style={[styles.help, { color: colors.muted }]}>
        Your draft is kept on this device if onboarding is interrupted. Completing it saves your preferences to your profile.
      </Text>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  progressCard: { borderWidth: 1, borderRadius: 18, padding: 18, gap: 7 },
  progressTitle: { fontSize: 19, fontWeight: '700' },
  progressBody: { fontSize: 14, lineHeight: 21 },
  appearanceField: { gap: 9 },
  help: { fontSize: 13, lineHeight: 20 },
  actions: { gap: 10 },
  footer: { fontSize: 13, lineHeight: 20, textAlign: 'center' },
});
