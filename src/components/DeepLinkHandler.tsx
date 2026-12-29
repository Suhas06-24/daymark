import * as Linking from 'expo-linking';
import { usePathname, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { useAuth } from '../state/AuthContext';

/** Observe both cold-start URLs and links delivered while Daymark is running. */
export function DeepLinkHandler() {
  const url = Linking.useLinkingURL();
  const { handleAuthCallback, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const lastUrl = useRef<string | null>(null);

  useEffect(() => {
    if (!url || loading || lastUrl.current === url) return;
    lastUrl.current = url;
    let authUrl = url;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        const candidate = new URL(url);
        if (candidate.origin === window.location.origin && candidate.pathname === '/auth/callback') {
          // The web export is a development preview. Map only its same-origin
          // callback to the native callback shape; never accept another origin.
          authUrl = `daymark://auth/callback${candidate.search}${candidate.hash}`;
        }
      } catch {
        // Native/custom-scheme URLs are handled by the domain parser below.
      }
    }
    let active = true;
    void handleAuthCallback(authUrl).then((handled) => {
      if (active && handled && pathname !== '/auth/callback') {
        router.replace('/auth/callback');
      }
    });
    return () => {
      active = false;
    };
  }, [handleAuthCallback, loading, pathname, router, url]);

  return null;
}
