import { useRouter } from 'expo-router';
import { DaymarkButton, StatusMessage } from '../../src/components/auth-ui';
import { LoadingScreen } from '../../src/components/auth-ui';
import { AuthLayout } from '../../src/components/auth-ui';
import { useAuth } from '../../src/state/AuthContext';

export default function AuthCallbackScreen() {
  const router = useRouter();
  const { callbackStatus, callbackMessage, callbackIntent, recoveryMode } = useAuth();

  if (callbackStatus === 'idle' || callbackStatus === 'loading') {
    return <LoadingScreen message={callbackStatus === 'loading' ? callbackMessage ?? 'Verifying your secure link…' : 'Checking your secure link…'} />;
  }

  const success = callbackStatus === 'success';
  const isRecovery = success ? recoveryMode : callbackIntent === 'recovery';
  const recoveryAction = isRecovery ? '/forgot-password' : '/verify-email';
  const actionLabel = isRecovery ? 'Request a new recovery link' : 'Resend confirmation email';
  return (
    <AuthLayout
      title={success ? 'You’re verified' : 'This link needs attention'}
      eyebrow="Daymark secure link"
      subtitle={success
        ? isRecovery ? 'Your recovery link is ready. Choose a new password next.' : 'Your email is confirmed and your account is ready.'
        : callbackIntent
          ? isRecovery ? 'The recovery link may be invalid, expired, or already used.' : 'The confirmation link may be invalid, expired, or already used.'
          : 'The link may be invalid, expired, or already used.'}
    >
      <StatusMessage
        message={callbackMessage ?? (success ? 'Authentication completed.' : 'Request a new authentication link.')}
        tone={success ? 'success' : 'error'}
      />
      {success ? (
        <DaymarkButton label="Continue to Daymark" onPress={() => router.replace('/')} />
      ) : callbackIntent ? (
        <>
          <DaymarkButton label={actionLabel} onPress={() => router.replace(recoveryAction)} />
          <DaymarkButton label="Back to sign in" variant="secondary" onPress={() => router.replace('/sign-in')} />
        </>
      ) : (
        <>
          <DaymarkButton label="Back to sign in" onPress={() => router.replace('/sign-in')} />
          <DaymarkButton label="Request a new link" variant="secondary" onPress={() => router.replace('/forgot-password')} />
        </>
      )}
    </AuthLayout>
  );
}
