import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BrandMark, DaymarkButton, StatusMessage } from '../../src/components/auth-ui';
import { Card, PageHeader, Screen } from '../../src/components/ui';
import { useApp } from '../../src/state/AppContext';
import { useAuth } from '../../src/state/AuthContext';
import { useProfile } from '../../src/state/ProfileContext';

export default function DashboardScreen() {
  const router = useRouter();
  const { colors } = useApp();
  const { signOut, user } = useAuth();
  const { profile } = useProfile();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = profile?.display_name?.trim();

  async function handleSignOut() {
    setBusy(true);
    setError(null);
    try {
      await signOut();
      router.replace('/welcome');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not sign out. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <View style={styles.topBar}>
        <BrandMark />
      </View>
      <PageHeader
        eyebrow="Your Daymark space"
        title={name ? `Welcome, ${name}` : 'Welcome to Daymark'}
        subtitle="A calm place for your next chapter."
      />
      <Card>
        <Text style={[styles.cardTitle, { color: colors.text }]}>You’re all set</Text>
        <Text style={[styles.body, { color: colors.muted }]}>
          Your account and preferences are saved securely. This phase introduces authentication and onboarding; planner features remain for a later phase.
        </Text>
        <View style={styles.actions}>
          <DaymarkButton label="Edit profile" onPress={() => router.push('/profile')} />
          <DaymarkButton label="Sign out" variant="secondary" loading={busy} onPress={handleSignOut} />
        </View>
        {error ? <StatusMessage message={error} tone="error" /> : null}
      </Card>
      <Text style={[styles.footer, { color: colors.muted }]}>
        Signed in as {user?.email ?? 'your account'}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { alignItems: 'flex-start' },
  cardTitle: { fontSize: 21, fontWeight: '700' },
  body: { fontSize: 15, lineHeight: 23 },
  actions: { gap: 10, marginTop: 4 },
  footer: { fontSize: 13, textAlign: 'center', marginTop: 8 },
});
