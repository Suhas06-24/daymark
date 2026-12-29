import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AuthLayout,
  Checkbox,
  DaymarkButton,
  DaymarkField,
  PasswordField,
  StatusMessage,
} from '../../src/components/auth-ui';
import {
  normalizeEmail,
  passwordStrength,
  validateEmail,
  validateFullName,
  validatePassword,
  validatePasswordConfirmation,
} from '../../src/domain/auth';
import { useApp } from '../../src/state/AppContext';
import { useAuth } from '../../src/state/AuthContext';

interface RegisterErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmation?: string;
  terms?: string;
}

export default function RegisterScreen() {
  const router = useRouter();
  const { colors } = useApp();
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const strength = passwordStrength(password);

  async function handleRegister() {
    const nextErrors: RegisterErrors = {
      fullName: validateFullName(fullName) ?? undefined,
      email: validateEmail(email) ?? undefined,
      password: validatePassword(password) ?? undefined,
      confirmation: validatePasswordConfirmation(password, confirmation) ?? undefined,
      terms: terms ? undefined : 'Acknowledge the Terms and Privacy Policy placeholder to continue.',
    };
    setErrors(nextErrors);
    setError(null);
    if (Object.values(nextErrors).some(Boolean)) return;

    setBusy(true);
    try {
      const result = await register(fullName, email, password);
      if (result === 'duplicate') {
        setError('An account with this email already exists. Try signing in instead.');
        return;
      }
      if (result === 'confirmation') {
        router.replace({ pathname: '/verify-email', params: { email: normalizeEmail(email) } });
      } else {
        router.replace('/');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create your account. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      eyebrow="Get started"
      subtitle="A few details, then a more personal Daymark."
      back
      onBack={() => router.replace('/welcome')}
      footer={(
        <Pressable accessibilityRole="button" onPress={() => router.replace('/sign-in')}>
          <Text style={[styles.footerLink, { color: colors.accent }]}>Already have an account? Sign in</Text>
        </Pressable>
      )}
    >
      <DaymarkField
        label="Full name"
        value={fullName}
        onChangeText={setFullName}
        placeholder="Your name"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        error={errors.fullName}
      />
      <DaymarkField
        label="Email address"
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        error={errors.email}
      />
      <PasswordField
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder="At least 8 characters"
        autoComplete="new-password"
        textContentType="newPassword"
        error={errors.password}
      />
      <StatusMessage message={`${strength.label}. ${strength.guidance}`} />
      <PasswordField
        label="Confirm password"
        value={confirmation}
        onChangeText={setConfirmation}
        placeholder="Enter your password again"
        autoComplete="new-password"
        textContentType="newPassword"
        error={errors.confirmation}
      />
      <Checkbox
        label="I acknowledge the Terms of Use and Privacy Policy (published links coming soon)."
        checked={terms}
        onChange={setTerms}
        error={errors.terms}
      />
      {error ? <StatusMessage message={error} tone="error" /> : null}
      <DaymarkButton label="Create account" loading={busy} onPress={handleRegister} />
      <View style={styles.note}>
        <Text style={[styles.noteText, { color: colors.muted }]}>
          We’ll send a confirmation link to your email. Passwords are handled by Supabase Auth and are never stored in Daymark.
        </Text>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  footerLink: { fontSize: 14, fontWeight: '600', textAlign: 'center', minHeight: 44, lineHeight: 44 },
  noteText: { fontSize: 13, lineHeight: 20, textAlign: 'center' },
  note: { paddingHorizontal: 8 },
});
