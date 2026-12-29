import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { AuthLayout, DaymarkButton, DaymarkField, StatusMessage } from '../../src/components/auth-ui';
import { validateEmail } from '../../src/domain/auth';
import { useApp } from '../../src/state/AppContext';
import { useAuth } from '../../src/state/AuthContext';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { colors } = useApp();
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleResetRequest() {
    const validation = validateEmail(email);
    setFieldError(validation);
    setError(null);
    setSent(false);
    if (validation) return;
    setBusy(true);
    try {
      await requestPasswordReset(email);
      // Do not reveal whether an account exists for this address.
      setSent(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not request a reset email.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      eyebrow="Account recovery"
      subtitle="Enter your email and we’ll send a secure recovery link if an account exists."
      back
      onBack={() => router.replace('/sign-in')}
      footer={(
        <Pressable accessibilityRole="button" onPress={() => router.replace('/sign-in')}>
          <Text style={[styles.footerLink, { color: colors.accent }]}>Back to sign in</Text>
        </Pressable>
      )}
    >
      <DaymarkField
        label="Email address"
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          setFieldError(null);
          setSent(false);
        }}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={() => void handleResetRequest()}
        error={fieldError}
      />
      {error ? <StatusMessage message={error} tone="error" /> : null}
      {sent ? (
        <StatusMessage
          tone="success"
          message={`If an account exists for ${email.trim()}, a password reset email is on its way. Check your inbox and spam folder.`}
        />
      ) : null}
      <DaymarkButton label={sent ? 'Send another reset email' : 'Send reset email'} loading={busy} onPress={handleResetRequest} />
      <Text style={[styles.help, { color: colors.muted }]}>
        For your security, the response is the same whether or not an account is registered.
      </Text>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  footerLink: { fontSize: 14, fontWeight: '600', textAlign: 'center', minHeight: 44, lineHeight: 44 },
  help: { fontSize: 13, lineHeight: 20, textAlign: 'center' },
});
