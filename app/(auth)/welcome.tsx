import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { AuthLayout, DaymarkButton, StatusMessage } from '../../src/components/auth-ui';
import { useApp } from '../../src/state/AppContext';
import { useAuth } from '../../src/state/AuthContext';

export default function WelcomeScreen() {
  const router = useRouter();
  const { colors } = useApp();
  const { configured, configurationError } = useAuth();

  return (
    <AuthLayout
      eyebrow="A calmer way to begin"
      title="Make space for what matters."
      subtitle="Daymark brings your intentions and daily rhythm into one quiet, considered place."
      footer={(
        <Text style={[styles.footer, { color: colors.muted }]}>
          Your account is private. Your preferences stay yours.
        </Text>
      )}
    >
      <View style={[styles.quoteCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.quoteMark, { backgroundColor: colors.accent }]} />
        <Text style={[styles.quote, { color: colors.text }]}>Small steps. A clearer day.</Text>
        <Text style={[styles.quoteBody, { color: colors.muted }]}>
          Create an account to personalize your Daymark experience.
        </Text>
      </View>
      {!configured ? <StatusMessage message={configurationError ?? 'Cloud sign-in is not configured.'} tone="error" /> : null}
      <View style={styles.actions}>
        <DaymarkButton label="Create account" onPress={() => router.push('/register')} />
        <DaymarkButton label="Sign in" variant="secondary" onPress={() => router.push('/sign-in')} />
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  quoteCard: { borderWidth: 1, borderRadius: 20, padding: 22, gap: 10 },
  quoteMark: { width: 30, height: 3, borderRadius: 2, marginBottom: 8 },
  quote: { fontSize: 23, lineHeight: 30, fontWeight: '700', letterSpacing: -0.4 },
  quoteBody: { fontSize: 15, lineHeight: 22 },
  actions: { gap: 11 },
  footer: { fontSize: 13, lineHeight: 20, textAlign: 'center' },
});
