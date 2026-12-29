import { Redirect } from 'expo-router';
import { LoadingScreen } from '../src/components/auth-ui';
import { useAuth } from '../src/state/AuthContext';
import { useProfile } from '../src/state/ProfileContext';

export default function IndexScreen() {
  const { user, loading, recoveryMode } = useAuth();
  const { profile, loading: profileLoading } = useProfile();

  if (loading || Boolean(user && profileLoading)) return <LoadingScreen />;
  if (!user) return <Redirect href="/welcome" />;
  if (recoveryMode) return <Redirect href="/reset-password" />;
  if (!profile?.onboarding_completed_at) return <Redirect href="/onboarding" />;
  return <Redirect href="/dashboard" />;
}
