import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AuthLayout, DaymarkButton, DaymarkField, StatusMessage } from '../../src/components/auth-ui';
import { normalizeEmail, validateEmail } from '../../src/domain/auth';
import { useApp } from '../../src/state/AppContext';
import { useAuth } from '../../src/state/AuthContext';

export default function VerifyEmailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string | string[] }>();
  const paramEmail = Array.isArray(params.email) ? params.email[0] : params.email;
  const { colors } = useApp();
  const { resendConfirmation } = useAuth();
  const [email, setEmail] = useState(paramEmail ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [fieldError, setFieldError] = useState<string | null>(null);

  useEffect(() => {
    if (paramEmail) setEmail(paramEmail);
  }, [paramEmail]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((current) => Math.max(0, current - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function handleResend() {
    const validation = validateEmail(email);
    setFieldError(validation);
    setError(null);
    setSent(false);
    if (validation || cooldown > 0) return;
    setBusy(true);
    try {
      await resendConfirmation(email);
      setSent(true);
      setCooldown(60);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Could not resend the email.';
      setError(message);
      if (message.toLowerCase().includes('too many')) setCooldown(60);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Check your inbox"
      eyebrow="One quick step"
      subtitle="Confirm your email address to finish creating your Daymark account."
      back
      onBack={() => router.replace('/sign-in')}
      footer={(
        <Pressable accessibilityRole="button" onPress={() => router.replace('/sign-in')}>
          <Text style={[styles.footerLink, { color: colors.accent }]}>Back to sign in</Text>
        </Pressable>
      )}
    >
      <View style={[styles.emailCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.emailLabel, { color: colors.muted }]}>Confirmation email sent to</Text>
        <Text style={[styles.email, { color: colors.text }]}>{email || 'your email address'}</Text>
      </View>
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
        error={fieldError}
        hint="Check the address above, or enter it here to resend."
      />
      {error ? <StatusMessage message={error} tone="error" /> : null}
      {sent ? <StatusMessage message="A fresh confirmation email has been sent. It may take a moment to arrive." tone="success" /> : null}
      <DaymarkButton
        label={cooldown > 0 ? `Resend available in ${cooldown}s` : 'Resend confirmation email'}
        variant="secondary"
        loading={busy}
        disabled={cooldown > 0}
        onPress={handleResend}
      />
      <DaymarkButton label="I’ve confirmed — sign in" onPress={() => router.replace('/sign-in')} />
      <Text style={[styles.help, { color: colors.muted }]}>
        Confirmation links expire and can be used once. If a link does not work, request a fresh one above.
      </Text>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  emailCard: { borderWidth: 1, borderRadius: 16, padding: 18, gap: 6 },
  emailLabel: { fontSize: 13 },
  email: { fontSize: 18, fontWeight: '700' },
  footerLink: { fontSize: 14, fontWeight: '600', textAlign: 'center', minHeight: 44, lineHeight: 44 },
  help: { fontSize: 13, lineHeight: 20, textAlign: 'center' },
});
