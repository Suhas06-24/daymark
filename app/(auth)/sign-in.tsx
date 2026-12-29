import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AuthLayout, DaymarkButton, DaymarkField, PasswordField, StatusMessage } from '../../src/components/auth-ui';
import { normalizeEmail, validateEmail } from '../../src/domain/auth';
import { useApp } from '../../src/state/AppContext';
import { useAuth } from '../../src/state/AuthContext';

export default function SignInScreen() {
  const router = useRouter();
  const { colors } = useApp();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSignIn() {
    const nextErrors = {
      email: validateEmail(email) ?? undefined,
      password: password ? undefined : 'Enter your password.',
    };
    setErrors(nextErrors);
    setError(null);
    if (nextErrors.email || nextErrors.password) return;
    setBusy(true);
    try {
      await signIn(email, password);
      router.replace('/');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not sign in. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      eyebrow="Sign in"
      subtitle="Return to your quiet corner of Daymark."
      back
      onBack={() => router.replace('/welcome')}
      footer={(
        <View style={styles.footer}>
          <Pressable accessibilityRole="button" onPress={() => router.push('/forgot-password')}>
            <Text style={[styles.link, { color: colors.accent }]}>Forgot your password?</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => router.push('/register')}>
            <Text style={[styles.link, { color: colors.accent }]}>New to Daymark? Create an account</Text>
          </Pressable>
        </View>
      )}
    >
      <DaymarkField
        label="Email address"
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        error={errors.email}
      />
      <PasswordField
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder="Your password"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={() => void handleSignIn()}
        error={errors.password}
      />
      {error ? <StatusMessage message={error} tone="error" /> : null}
      <DaymarkButton label="Sign in" loading={busy} onPress={handleSignIn} />
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/verify-email', params: { email: normalizeEmail(email) } })}
      >
        <Text style={[styles.confirmLink, { color: colors.muted }]}>Need to confirm your email? Resend confirmation</Text>
      </Pressable>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  footer: { gap: 4, alignItems: 'center' },
  link: { fontSize: 14, fontWeight: '600', textAlign: 'center', minHeight: 44, lineHeight: 44 },
  confirmLink: { fontSize: 13, lineHeight: 20, textAlign: 'center', minHeight: 44 },
});
