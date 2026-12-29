import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { isThemePreference, makeProfileWrite, type Profile, type ProfileInput, type ProfileWrite } from '../domain/profile';
import { supabase } from '../lib/supabase';
import { useApp } from './AppContext';
import { useAuth } from './AuthContext';

const PROFILE_COLUMNS = 'id, created_at, updated_at, display_name, timezone, appearance, onboarding_completed_at';

interface ProfileContextValue {
  profile: Profile | null;
  loading: boolean;
  error: string | null;
  refreshProfile: () => Promise<void>;
  saveProfile: (input: ProfileInput, completeOnboarding?: boolean) => Promise<Profile>;
  clearError: () => void;
}

const ProfileContext = createContext<ProfileContextValue | null>(null);

function profileError(): Error {
  return new Error('Your profile could not be saved. Please try again.');
}

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { setTheme } = useApp();
  const userId = user?.id;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef(0);

  const refreshProfile = useCallback(async () => {
    const request = ++requestRef.current;
    if (!userId || !supabase) {
      setProfile(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      // RLS restricts this read to the authenticated owner. No user ID from
      // form input or arbitrary client state is used for the query.
      const { data, error: loadError } = await supabase
        .from('profiles')
        .select(PROFILE_COLUMNS)
        .maybeSingle();
      if (request !== requestRef.current) return;
      if (loadError) {
        setProfile(null);
        setError('Your profile could not be loaded. Check your connection and try again.');
        return;
      }
      const row = data as Profile | null;
      setProfile(row && isThemePreference(row.appearance) ? row : null);
    } catch {
      if (request === requestRef.current) {
        setProfile(null);
        setError('Your profile could not be loaded. Check your connection and try again.');
      }
    } finally {
      if (request === requestRef.current) setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    setProfile(null);
    setError(null);
    void refreshProfile();
    return () => {
      requestRef.current += 1;
    };
  }, [refreshProfile]);

  useEffect(() => {
    if (profile && isThemePreference(profile.appearance)) setTheme(profile.appearance);
  }, [profile?.appearance, setTheme]);

  const saveProfile = useCallback(async (input: ProfileInput, completeOnboarding = false): Promise<Profile> => {
    if (!userId || !supabase) throw new Error('Sign in before saving your profile.');
    const client = supabase;
    const write: ProfileWrite = makeProfileWrite(input, completeOnboarding);
    let saved: Profile | null = null;

    const updateRow = async (id: string): Promise<Profile | null> => {
      const { data, error: updateError } = await client
        .from('profiles')
        .update(write)
        .eq('id', id)
        .select(PROFILE_COLUMNS)
        .maybeSingle();
      if (updateError) throw profileError();
      return data as Profile | null;
    };

    try {
      if (profile) {
        saved = await updateRow(profile.id);
      } else {
        const { data, error: insertError } = await client
          .from('profiles')
          // Deliberately omit id: DEFAULT auth.uid() assigns the owner.
          .insert(write)
          .select(PROFILE_COLUMNS)
          .single();
        if (!insertError) {
          saved = data as Profile;
        } else if (insertError.code === '23505') {
          // A repeated tap or another device may have created the row already.
          // Reconcile to that row instead of attempting a duplicate insert.
          const { data: existing, error: existingError } = await client
            .from('profiles')
            .select(PROFILE_COLUMNS)
            .maybeSingle();
          if (existingError || !existing) throw profileError();
          saved = await updateRow((existing as Profile).id);
        } else {
          throw profileError();
        }
      }
      if (!saved) throw profileError();
      setProfile(saved);
      setError(null);
      return saved;
    } catch (cause) {
      // Save failures are shown by the calling form. Keep the context error
      // reserved for profile loading so a failed save is not confused with an
      // unknown onboarding state at the root navigator.
      throw cause instanceof Error ? cause : profileError();
    }
  }, [profile, userId]);

  const value: ProfileContextValue = {
    profile,
    loading,
    error,
    refreshProfile,
    saveProfile,
    clearError: () => setError(null),
  };

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileContextValue {
  const value = useContext(ProfileContext);
  if (!value) throw new Error('useProfile must be used inside ProfileProvider');
  return value;
}
