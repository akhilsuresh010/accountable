import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { setAuthTokenProvider, setUnauthorizedHandler } from '../api/client';
import type { AuthConfig, AuthUser } from '../api/types';

export const TEST_SESSION_STORAGE_KEY = 'accountable-test-session';

interface StoredTestSession {
  access_token: string;
  user: {
    id: string;
    email: string;
    full_name?: string | null;
  };
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  configError: string | null;
  testMode: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

let activeToken: string | null = null;
setAuthTokenProvider(() => activeToken);

const supabaseClients = new Map<string, SupabaseClient>();

function getSupabaseClient(url: string, publishableKey: string): SupabaseClient {
  const cacheKey = `${url}|${publishableKey}`;
  let client = supabaseClients.get(cacheKey);
  if (!client) {
    client = createClient(url, publishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
    supabaseClients.set(cacheKey, client);
  }
  return client;
}

export function deriveDisplayName(email: string, fullName?: string | null): string {
  if (fullName && fullName.trim()) return fullName.trim();
  const trimmed = email.trim();
  if (trimmed.includes('@')) {
    const local = trimmed.split('@', 1)[0].trim();
    if (local) return local;
  }
  return trimmed || 'Team member';
}

export function deriveInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return '?';
}

function buildAuthUser(id: string, email: string, fullName?: string | null): AuthUser {
  const name = deriveDisplayName(email, fullName);
  return {
    id,
    email,
    name,
    initials: deriveInitials(name),
  };
}

function userFromSupabaseSession(session: Session | null): AuthUser | null {
  if (!session?.user) return null;
  const fullName =
    typeof session.user.user_metadata?.full_name === 'string'
      ? session.user.user_metadata.full_name
      : null;
  return buildAuthUser(session.user.id, session.user.email ?? '', fullName);
}

function readStoredTestSession(): StoredTestSession | null {
  try {
    const raw = localStorage.getItem(TEST_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredTestSession;
    if (parsed?.access_token && parsed?.user?.id && parsed?.user?.email) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredTestSession(session: StoredTestSession | null): void {
  try {
    if (session) {
      localStorage.setItem(TEST_SESSION_STORAGE_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(TEST_SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access failures.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [config, setConfig] = useState<AuthConfig | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [configError, setConfigError] = useState<string | null>(null);

  const applySession = useCallback((token: string | null, nextUser: AuthUser | null) => {
    activeToken = token;
    setUser(nextUser);
  }, []);

  const signOut = useCallback(async () => {
    activeToken = null;
    setUser(null);
    queryClient.clear();
    if (config?.test_mode) {
      writeStoredTestSession(null);
      return;
    }
    if (config?.supabase_url && config?.supabase_publishable_key) {
      const client = getSupabaseClient(config.supabase_url, config.supabase_publishable_key);
      await client.auth.signOut().catch(() => undefined);
    }
  }, [config, queryClient]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      void signOut();
    });
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | null = null;

    async function init() {
      try {
        const res = await fetch('/api/auth/config');
        if (!res.ok) throw new Error('Unable to load auth configuration');
        const cfg = (await res.json()) as AuthConfig;
        if (!active) return;
        setConfig(cfg);

        if (cfg.test_mode) {
          const saved = readStoredTestSession();
          if (saved) {
            applySession(
              saved.access_token,
              buildAuthUser(saved.user.id, saved.user.email, saved.user.full_name),
            );
          } else {
            applySession(null, null);
          }
          setLoading(false);
          return;
        }

        if (!cfg.supabase_url || !cfg.supabase_publishable_key) {
          setConfigError('Supabase settings are missing. Check .env and restart the app.');
          setLoading(false);
          return;
        }

        const supabase = getSupabaseClient(cfg.supabase_url, cfg.supabase_publishable_key);
        const { data } = await supabase.auth.getSession();
        if (!active) return;
        applySession(data.session?.access_token ?? null, userFromSupabaseSession(data.session));
        setLoading(false);

        const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
          applySession(session?.access_token ?? null, userFromSupabaseSession(session));
        });
        unsubscribe = () => sub.subscription.unsubscribe();
      } catch {
        if (!active) return;
        setConfigError("Couldn't reach the app. Check it's running, then try again.");
        setLoading(false);
      }
    }

    void init();
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [applySession]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!config) throw new Error("Couldn't reach the app. Check it's running, then try again.");
      if (config.test_mode) {
        const res = await fetch('/api/test/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        if (!res.ok) {
          throw new Error('Invalid email or password.');
        }
        const data = (await res.json()) as StoredTestSession;
        writeStoredTestSession(data);
        applySession(
          data.access_token,
          buildAuthUser(data.user.id, data.user.email, data.user.full_name),
        );
        return;
      }

      if (!config.supabase_url || !config.supabase_publishable_key) {
        throw new Error('Supabase settings are missing.');
      }
      const supabase = getSupabaseClient(config.supabase_url, config.supabase_publishable_key);
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.session) {
        throw new Error('Invalid email or password.');
      }
      applySession(data.session.access_token, userFromSupabaseSession(data.session));
    },
    [applySession, config],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        configError,
        testMode: Boolean(config?.test_mode),
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
