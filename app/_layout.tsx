import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DeepLinkHandler } from '../src/components/DeepLinkHandler';
import { AuthLayout, DaymarkButton, LoadingScreen, StatusMessage } from '../src/components/auth-ui';
import { AppProvider, useApp } from '../src/state/AppContext';
import { AuthProvider, useAuth } from '../src/state/AuthContext';
import { ProfileProvider, useProfile } from '../src/state/ProfileContext';

function ProfileLoadError() {
  const { error, refreshProfile } = useProfile();
  const { signOut } = useAuth();
  return (
    <AuthLayout
      title="We couldn’t load your profile"
      eyebrow="Daymark"
      subtitle="Your account is still signed in. Retry the secure profile check before continuing."
    >
      <StatusMessage message={error ?? 'Your profile could not be loaded.'} tone="error" />
      <DaymarkButton label="Try again" onPress={() => void refreshProfile()} />
      <DaymarkButton
        label="Sign out"
        variant="secondary"
        onPress={() => { void signOut().catch(() => undefined); }}
      />
    </AuthLayout>
  );
}

function RootNavigator() {
  const { colors, resolvedTheme } = useApp();
  const { user, loading, recoveryMode } = useAuth();
  const { profile, error: profileError } = useProfile();
  // Keep the navigator mounted while a profile is restored. Unmounting it here
  // resets Expo Router to its anchor and can skip a verified callback screen.
  const restoring = loading;
  const profileUnavailable = Boolean(user && !recoveryMode && profileError);
  const onboardingComplete = Boolean(profile?.onboarding_completed_at);

  return (
    <>
      <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />
      {restoring ? <LoadingScreen /> : profileUnavailable ? <ProfileLoadError /> : (
        <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="auth/callback" />
            <Stack.Screen name="reset-password" />
            <Stack.Protected guard={!user}>
              <Stack.Screen name="(auth)" />
            </Stack.Protected>
            <Stack.Protected guard={Boolean(user) && !recoveryMode && !onboardingComplete}>
              <Stack.Screen name="(onboarding)" />
            </Stack.Protected>
            <Stack.Protected guard={Boolean(user) && !recoveryMode && onboardingComplete}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="account" />
            </Stack.Protected>
        </Stack>
      )}
      <DeepLinkHandler />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <AuthProvider>
          <ProfileProvider>
            <RootNavigator />
          </ProfileProvider>
        </AuthProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}
