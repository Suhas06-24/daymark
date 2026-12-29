import { useRouter } from 'expo-router';
import { useState } from 'react';
import { AuthLayout, DaymarkButton, PasswordField, StatusMessage } from '../src/components/auth-ui';
import { validatePassword, validatePasswordConfirmation } from '../src/domain/auth';
import { useAuth } from '../src/state/AuthContext';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { user, recoveryMode, updatePassword, finishPasswordRecovery } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirmation?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState(false);

  if (!user || !recoveryMode) {
    return (
      <AuthLayout
        title="This reset link is no longer active"
        eyebrow="Password recovery"
        subtitle="Open the latest recovery link from your email, or request a new one."
      >
        <StatusMessage message="The recovery session is missing, invalid, or has expired." tone="error" />
        <DaymarkButton label="Request a new reset link" onPress={() => router.replace('/forgot-password')} />
        <DaymarkButton label="Back to sign in" variant="secondary" onPress={() => router.replace('/sign-in')} />
      </AuthLayout>
    );
  }

  if (complete) {
    return (
      <AuthLayout
        title="Password updated"
        eyebrow="All set"
        subtitle="Your new password is confirmed. You can continue to Daymark."
      >
        <StatusMessage message="Your password has been reset successfully." tone="success" />
        <DaymarkButton
          label="Continue to Daymark"
          onPress={() => {
            finishPasswordRecovery();
            router.replace('/');
          }}
        />
      </AuthLayout>
    );
  }

  async function handleUpdate() {
    const nextErrors = {
      password: validatePassword(password) ?? undefined,
      confirmation: validatePasswordConfirmation(password, confirmation) ?? undefined,
    };
    setErrors(nextErrors);
    setError(null);
    if (nextErrors.password || nextErrors.confirmation) return;
    setBusy(true);
    try {
      await updatePassword(password, confirmation);
      setComplete(true);
      setPassword('');
      setConfirmation('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update your password.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Choose a new password"
      eyebrow="Secure recovery"
      subtitle="Use a unique password you don’t use elsewhere."
    >
      <PasswordField
        label="New password"
        value={password}
        onChangeText={setPassword}
        placeholder="At least 8 characters"
        autoComplete="new-password"
        textContentType="newPassword"
        error={errors.password}
      />
      <PasswordField
        label="Confirm new password"
        value={confirmation}
        onChangeText={setConfirmation}
        placeholder="Enter your new password again"
        autoComplete="new-password"
        textContentType="newPassword"
        error={errors.confirmation}
      />
      {error ? <StatusMessage message={error} tone="error" /> : null}
      <DaymarkButton label="Update password" loading={busy} onPress={handleUpdate} />
      <DaymarkButton
        label="Cancel recovery"
        variant="ghost"
        onPress={() => {
          finishPasswordRecovery();
          router.replace('/');
        }}
      />
    </AuthLayout>
  );
}
