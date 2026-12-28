import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Card, Field, PageHeader, Screen } from '../src/components/ui';
import { useAuth } from '../src/state/AuthContext';
import { useApp } from '../src/state/AppContext';

export default function AccountScreen() {
  const router = useRouter();
  const { colors } = useApp();
  const {
    user,
    loading,
    configured,
    configurationError,
    error,
    signIn,
    signUp,
    signOut,
  } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <View style={styles.topBar}>
        <Button compact variant="ghost" label="Back" onPress={() => router.back()} />
      </View>
      <PageHeader eyebrow="Account" title="Private sign-in" subtitle="Your guest data is never uploaded automatically." />
      {!configured ? (
        <Card>
          <Text style={[styles.title, { color: colors.text }]}>Cloud sign-in is not configured</Text>
          <Text style={{ color: colors.muted, lineHeight: 22 }}>
            {configurationError ?? 'Add the public Supabase URL and anon key to the native app environment before using account sign-in.'}
          </Text>
          <Text style={{ color: colors.muted, lineHeight: 22 }}>
            Local guest tracking remains available. No credentials are stored in this project.
          </Text>
        </Card>
      ) : loading ? (
        <Text style={{ color: colors.muted }}>Restoring your session…</Text>
      ) : user ? (
        <Card>
          <Text style={[styles.title, { color: colors.text }]}>Signed in</Text>
          <Text style={{ color: colors.muted }}>{user.email}</Text>
          <Text style={{ color: colors.muted, lineHeight: 22 }}>
            Cloud sync is not enabled yet. Signing out will not delete your local guest data.
          </Text>
          <Button label="Sign out" variant="danger" disabled={busy} onPress={() => run(signOut)} />
        </Card>
      ) : (
        <Card>
          <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" />
          <Field label="Password" value={password} onChangeText={setPassword} placeholder="At least 6 characters" />
          {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
          <View style={styles.actions}>
            <Button label="Sign in" variant="primary" disabled={busy} onPress={() => run(() => signIn(email, password))} />
            <Button label="Create account" disabled={busy} onPress={() => run(() => signUp(email, password))} />
          </View>
          <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 20 }}>
            Account creation may require email confirmation, depending on your Supabase project settings.
          </Text>
        </Card>
      )}
      {error && user ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { alignItems: 'flex-start' },
  title: { fontSize: 19, fontWeight: '700' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
