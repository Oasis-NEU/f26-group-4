// Who's signed in. This is the app's only context (docs/data-layer.md, rule 5):
// everything else comes from services. Signing in or out flips the guards in
// src/app/_layout.tsx, which moves the app between Login and the tabs.
import type { Session, User } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, use, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import * as Linking from 'expo-linking';
import { Platform } from 'react-native';
import { authStorage } from '@/lib/auth-storage';
import { parseRecoveryLink } from '@/utils/recovery-link';
import { supabase } from '@/lib/supabase';

const RECOVERY_KEY = 'oasis.password-recovery-user';
const INVALID_LINK = 'This reset link is invalid or expired. Request a new link.';

// This marker only restores the recovery screen after a refresh.
// Supabase still verifies the session and authorizes the password change.
function readRecoveryUser(): string | null {
  try { return authStorage?.getItem(RECOVERY_KEY) ?? null; } catch { return null; }
}
function storeRecoveryUser(id: string | null) {
  try {
    if (id) authStorage?.setItem(RECOVERY_KEY, id);
    else authStorage?.removeItem(RECOVERY_KEY);
  } catch { /* Recovery still works if storage is unavailable. */ }
}

type SignUpFields = { email: string; password: string; username: string; name: string };

type SessionValue = {
  user: User | null;
  // True until the saved session has been read, so the app doesn't flash Login.
  isLoading: boolean;
  isRecovering: boolean;
  recoveryReady: boolean;
  recoveryError: string;
  resetPassword: (password: string) => Promise<void>;
  leaveRecovery: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  // needsEmailConfirmation is true when the project asks new accounts to
  // confirm their email first. The shared dev project doesn't.
  signUp: (fields: SignUpFields) => Promise<{ needsEmailConfirmation: boolean }>;
  signInAsDemoUser: (username: string) => Promise<void>;
  finishOnboarding: () => Promise<void>;
  signOut: () => Promise<void>;
  // Deletes the account for good (the delete-account Edge Function), then signs out.
  deleteAccount: () => Promise<void>;
};

// The demo sign-in buttons on Login. On for the demo build only: they use the
// shared demo password, which ends up inside the app.
export const DEMO_LOGINS_ENABLED = process.env.EXPO_PUBLIC_DEMO_LOGINS === 'true';

// Demo accounts all use <username>@example.com (supabase/seed/accounts.json).
const DEMO_EMAIL_DOMAIN = 'example.com';

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const userIdRef = useRef<string | null>(null);
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveryReady, setRecoveryReady] = useState(false);
  const [recoveryError, setRecoveryError] = useState('');
  const recoveryUserRef = useRef<string | null>(null);
  const recoveryAttempt = useRef<{ url: string; promise: Promise<void> } | null>(null);

  useEffect(() => {
    // When a different person signs in (or everyone signs out), empty the
    // React Query cache, so nobody ever sees the last person's saves or settings.
    function applySession(session: Session | null) {
      const nextUser = session?.user ?? null;
      if ((nextUser?.id ?? null) !== userIdRef.current) {
        userIdRef.current = nextUser?.id ?? null;
        queryClient.clear();
      }
      setUser(nextUser);
    }

    async function handleRecoveryURL(url: string | null) {
      const link = parseRecoveryLink(url);
      if (link.kind === 'unrelated') return;
      setIsRecovering(true);

      if (link.kind === 'empty') {
        // A Strict Mode remount or a refreshed tab may already have consumed the URL.
        if (recoveryAttempt.current) await recoveryAttempt.current.promise;
        if (!recoveryUserRef.current) setRecoveryError(INVALID_LINK);
        return;
      }
      if (recoveryAttempt.current?.url === url) {
        await recoveryAttempt.current.promise;
        return;
      }

      setRecoveryReady(false);
      setRecoveryError('');
      recoveryUserRef.current = null;
      storeRecoveryUser(null);

      // Remove credentials/errors from browser history. Never log this URL.
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.history.replaceState(null, '', window.location.pathname);
      }

      const promise = (async () => {
        try {
          if (link.kind === 'invalid') throw new Error(INVALID_LINK);
          const result = link.kind === 'tokens'
            ? await supabase.auth.setSession({
                access_token: link.accessToken,
                refresh_token: link.refreshToken,
              })
            : await supabase.auth.exchangeCodeForSession(link.code);
          if (result.error || !result.data.session) throw new Error(INVALID_LINK);

          // Ask the server to validate this user instead of trusting URL contents.
          const verified = await supabase.auth.getUser();
          if (verified.error || !verified.data.user) throw new Error(INVALID_LINK);
          recoveryUserRef.current = verified.data.user.id;
          storeRecoveryUser(verified.data.user.id);
          applySession(result.data.session);
          setRecoveryReady(true);
        } catch {
          setRecoveryError(INVALID_LINK);
        }
      })();
      recoveryAttempt.current = { url: url!, promise };
      await promise;
    }

    async function restoreSession() {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        applySession(data.session);
        const savedRecoveryUser = readRecoveryUser();
        if (savedRecoveryUser && data.session?.user.id === savedRecoveryUser) {
          setIsRecovering(true);
          const verified = await supabase.auth.getUser();
          if (!verified.error && verified.data.user?.id === savedRecoveryUser) {
            recoveryUserRef.current = savedRecoveryUser;
            setRecoveryReady(true);
          } else {
            setRecoveryError(INVALID_LINK);
            storeRecoveryUser(null);
          }
        } else if (savedRecoveryUser) {
          storeRecoveryUser(null);
        }

        const url = Platform.OS === 'web' && typeof window !== 'undefined'
          ? window.location.href
          : await Linking.getInitialURL();
        await handleRecoveryURL(url);
      } catch {
        setRecoveryError('Could not check your session. Please try again.');
      } finally {
        setIsLoading(false);
      }
    }

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      applySession(session);
      if (event === 'SIGNED_OUT') {
        recoveryUserRef.current = null;
        storeRecoveryUser(null);
        setRecoveryReady(false);
      }
    });
    const subscription = Linking.addEventListener('url', ({ url }) => {
      void handleRecoveryURL(url);
    });
    void restoreSession();
    return () => {
      data.subscription.unsubscribe();
      subscription.remove();
    };
  }, [queryClient]);

  const value = useMemo<SessionValue>(
    () => ({
      user,
      isLoading,
      isRecovering,
      recoveryReady,
      recoveryError,

      async resetPassword(password) {
        const expectedId = recoveryUserRef.current;
        if (!expectedId) throw new Error(INVALID_LINK);
        if (password.length < 6) throw new Error('Use at least 6 characters.');
        const verified = await supabase.auth.getUser();
        if (verified.error || verified.data.user?.id !== expectedId) throw new Error(INVALID_LINK);
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
      },

      async leaveRecovery() {
        // Sign out only the recovery user on this device.
        if (recoveryUserRef.current) {
          const { error } = await supabase.auth.signOut({ scope: 'local' });
          if (error) throw error;
          setUser(null);
        }
        storeRecoveryUser(null);
        recoveryUserRef.current = null;
        recoveryAttempt.current = null;
        setRecoveryReady(false);
        setRecoveryError('');
        setIsRecovering(false);
      },

      async signIn(email, password) {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
        if (error) throw error;
      },

      async signUp({ email, password, username, name }) {
        // A database trigger makes the profile from username and name.
        const { data, error } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: { data: { username: username.trim().toLowerCase(), name: name.trim(), onboarding_pending: true } },
        });
        if (error) throw error;
        return { needsEmailConfirmation: !data.session };
      },

      async signInAsDemoUser(username) {
        const password = process.env.EXPO_PUBLIC_DEMO_PASSWORD;
        if (!password) throw new Error('EXPO_PUBLIC_DEMO_PASSWORD is not set.');
        const { error } = await supabase.auth.signInWithPassword({
          email: `${username}@${DEMO_EMAIL_DOMAIN}`,
          password,
        });
        if (error) throw error;
      },

      async finishOnboarding() {
        const { data, error } = await supabase.auth.updateUser({
          data: { onboarding_pending: false },
        });
        if (error) throw error;
        if (data.user?.id === userIdRef.current) setUser(data.user);
      },

      async signOut() {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      },

      async deleteAccount() {
        const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
        if (error) throw error;
        // The account is gone, so only this phone's copy of the session is left to clear.
        await supabase.auth.signOut({ scope: 'local' });
      },
    }),
    [user, isLoading, isRecovering, recoveryReady, recoveryError],
  );

  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession(): SessionValue {
  const value = use(SessionContext);
  if (!value) {
    throw new Error('useSession() must be used inside <SessionProvider>.');
  }
  return value;
}

// The signed-in user's id, for screens behind the login gate, which only exist
// while someone is signed in. It's empty only for the moment between signing
// out and the gate moving away.
export function useUserId(): string {
  return useSession().user?.id ?? '';
}
