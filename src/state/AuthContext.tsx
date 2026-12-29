import type { Session, User } from '@supabase/supabase-js';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { AppState, Platform } from 'react-native';
import {
  AUTH_CALLBACK_URL,
  authErrorMessage,
  normalizeEmail,
  parseAuthCallbackUrl,
  validatePassword,
  validatePasswordConfirmation,
  type AuthCallbackType,
} from '../domain/auth';
import {
  isSupabaseConfigured,
  supabase,
  supabaseConfigurationError,
} from '../lib/supabase';

export type RegisterResult = 'confirmation' | 'signed-in' | 'duplicate';
export type CallbackStatus = 'idle' | 'loading' | 'success' | 'error';
export type CallbackIntent = 'signup' | 'recovery';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  loading: boolean;
  configured: boolean;
  configurationError: string | null;
  error: string | null;
  recoveryMode: boolean;
  callbackStatus: CallbackStatus;
  callbackMessage: string | null;
  callbackIntent: CallbackIntent | null;
  signIn: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<RegisterResult>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  resendConfirmation: (email: string) => Promise<void>;
  updatePassword: (password: string, confirmation: string) => Promise<void>;
  finishPasswordRecovery: () => void;
  handleAuthCallback: (url: string) => Promise<boolean>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function requireClient() {
  if (!supabase) throw new Error('Cloud sign-in is not configured. Add the public Supabase environment values.');
  return supabase;
}

function providerError(error: unknown): Error {
  return new Error(authErrorMessage(error));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [callbackStatus, setCallbackStatus] = useState<CallbackStatus>('idle');
  const [callbackMessage, setCallbackMessage] = useState<string | null>(null);
  const [callbackIntent, setCallbackIntent] = useState<CallbackIntent | null>(null);

  useEffect(() => {
    let mounted = true;
    if (!supabase) {
      setLoading(false);
      return () => {
        mounted = false;
      };
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (event === 'SIGNED_OUT') {
        setRecoveryMode(false);
        setCallbackStatus('idle');
        setCallbackMessage(null);
        setCallbackIntent(null);
      }
      if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true);
      if (event === 'SIGNED_IN') setRecoveryMode(false);
    });

    supabase.auth.getSession()
      .then(({ data, error: sessionError }) => {
        if (!mounted) return;
        if (sessionError) {
          setSession(null);
          setError('Your session could not be restored. Please sign in again.');
        } else {
          setSession(data.session);
        }
      })
      .catch(() => {
        if (!mounted) return;
        setSession(null);
        setError('Your session could not be restored. Please sign in again.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!client || Platform.OS === 'web') return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') client.auth.startAutoRefresh();
      else client.auth.stopAutoRefresh();
    });
    return () => {
      subscription.remove();
      client.auth.stopAutoRefresh();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    setError(null);
    setCallbackStatus('idle');
    setCallbackMessage(null);
    setCallbackIntent(null);
    try {
      const client = requireClient();
      const { error: signInError } = await client.auth.signInWithPassword({
        email: normalizeEmail(email),
        password,
      });
      if (signInError) throw providerError(signInError);
    } catch (cause) {
      throw cause instanceof Error ? cause : providerError(cause);
    }
  }, []);

  const register = useCallback(async (fullName: string, email: string, password: string): Promise<RegisterResult> => {
    setError(null);
    setCallbackStatus('idle');
    setCallbackMessage(null);
    setCallbackIntent(null);
    try {
      const client = requireClient();
      const { data, error: signUpError } = await client.auth.signUp({
        email: normalizeEmail(email),
        password,
        options: {
          emailRedirectTo: AUTH_CALLBACK_URL,
          data: { full_name: fullName.trim() },
        },
      });
      if (signUpError) throw providerError(signUpError);
      // Supabase may return an obfuscated user for an existing confirmed email.
      if (data.user && data.user.identities && data.user.identities.length === 0) return 'duplicate';
      return data.session ? 'signed-in' : 'confirmation';
    } catch (cause) {
      throw cause instanceof Error ? cause : providerError(cause);
    }
  }, []);

  const signOut = useCallback(async () => {
    setError(null);
    try {
      const client = requireClient();
      const { error: signOutError } = await client.auth.signOut();
      if (signOutError) throw providerError(signOutError);
      setSession(null);
      setRecoveryMode(false);
      setCallbackStatus('idle');
      setCallbackMessage(null);
      setCallbackIntent(null);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : authErrorMessage(cause);
      setError(message);
      throw cause instanceof Error ? cause : providerError(cause);
    }
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    setError(null);
    try {
      const client = requireClient();
      const { error: resetError } = await client.auth.resetPasswordForEmail(normalizeEmail(email), {
        redirectTo: AUTH_CALLBACK_URL,
      });
      if (resetError) throw providerError(resetError);
    } catch (cause) {
      throw cause instanceof Error ? cause : providerError(cause);
    }
  }, []);

  const resendConfirmation = useCallback(async (email: string) => {
    setError(null);
    try {
      const client = requireClient();
      const { error: resendError } = await client.auth.resend({
        type: 'signup',
        email: normalizeEmail(email),
        options: { emailRedirectTo: AUTH_CALLBACK_URL },
      });
      if (resendError) throw providerError(resendError);
    } catch (cause) {
      throw cause instanceof Error ? cause : providerError(cause);
    }
  }, []);

  const updatePassword = useCallback(async (password: string, confirmation: string) => {
    const passwordError = validatePassword(password) ?? validatePasswordConfirmation(password, confirmation);
    if (passwordError) throw new Error(passwordError);
    try {
      const client = requireClient();
      const { error: updateError } = await client.auth.updateUser({ password });
      if (updateError) throw providerError(updateError);
    } catch (cause) {
      throw cause instanceof Error ? cause : providerError(cause);
    }
  }, []);

  const finishPasswordRecovery = useCallback(() => {
    setRecoveryMode(false);
    setCallbackStatus('idle');
    setCallbackMessage(null);
    setCallbackIntent(null);
  }, []);

  const handleAuthCallback = useCallback(async (url: string): Promise<boolean> => {
    const parsed = parseAuthCallbackUrl(url);
    if (!parsed) return false;

    setCallbackStatus('loading');
    setCallbackMessage('Finishing your secure sign-in…');
    setCallbackIntent(parsed.type ? (parsed.type === 'recovery' ? 'recovery' : 'signup') : null);
    try {
      if (parsed.error) throw new Error(parsed.error);
      const client = requireClient();
      let established = false;

      if (parsed.code) {
        const { data, error: exchangeError } = await client.auth.exchangeCodeForSession(parsed.code);
        if (exchangeError) throw providerError(exchangeError);
        established = Boolean(data.session);
      } else if (parsed.tokenHash && parsed.type) {
        const { data, error: verifyError } = await client.auth.verifyOtp({
          token_hash: parsed.tokenHash,
          type: parsed.type as AuthCallbackType,
        });
        if (verifyError) throw providerError(verifyError);
        established = Boolean(data.session);
      } else if (parsed.accessToken && parsed.refreshToken) {
        // Compatibility with older email links that used the implicit flow.
        const { data, error: sessionError } = await client.auth.setSession({
          access_token: parsed.accessToken,
          refresh_token: parsed.refreshToken,
        });
        if (sessionError) throw providerError(sessionError);
        established = Boolean(data.session);
      }

      if (!established) throw new Error('This authentication link could not be verified. Request a new link.');
      setRecoveryMode(parsed.type === 'recovery');
      setCallbackStatus('success');
      setCallbackMessage(parsed.type === 'recovery'
        ? 'Your recovery link is verified. Choose a new password.'
        : 'Your email is confirmed. Your Daymark account is ready.');
      return true;
    } catch (cause) {
      setCallbackStatus('error');
      setCallbackMessage(cause instanceof Error ? cause.message : authErrorMessage(cause));
      return true;
    }
  }, []);

  const value: AuthContextValue = {
    session,
    user: session?.user ?? null,
    loading,
    configured: isSupabaseConfigured && Boolean(supabase),
    configurationError: supabaseConfigurationError,
    error,
    recoveryMode,
    callbackStatus,
    callbackMessage,
    callbackIntent,
    signIn,
    register,
    signOut,
    requestPasswordReset,
    resendConfirmation,
    updatePassword,
    finishPasswordRecovery,
    handleAuthCallback,
    clearError: () => setError(null),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
