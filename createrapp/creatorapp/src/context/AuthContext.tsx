/**
 * Authentication state: token/profile persistence, login/signup/logout and profile updates.
 */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { api, ApiError, setAuthToken, setUnauthorizedHandler } from '@/services/api';
import { clearAll, readCache, readToken, writeCache, writeToken } from '@/services/storage';
import type { AuthSession, AuthUser, CreatorProfile, SignupPayload } from '@/constants/types';

type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  profile: CreatorProfile | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (payload: SignupPayload) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  updateProfile: (profile?: CreatorProfile, user?: AuthUser) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface CachedSession {
  user: AuthUser;
  profile: CreatorProfile | null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<CreatorProfile | null>(null);
  const tokenRef = useRef<string | null>(null);

  const signOutLocally = useCallback(async () => {
    tokenRef.current = null;
    setAuthToken(null);
    setUser(null);
    setProfile(null);
    setStatus('signedOut');
    await clearAll();
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      void signOutLocally();
    });
    return () => setUnauthorizedHandler(null);
  }, [signOutLocally]);

  const refresh = useCallback(async () => {
    if (!tokenRef.current) return;
    const creator = await api.get<{ profile: CreatorProfile; user: AuthUser }>('/creator/profile');
    setUser(creator.data.user);
    setProfile(creator.data.profile);
    await writeCache({ user: creator.data.user, profile: creator.data.profile } satisfies CachedSession);
  }, []);

  useEffect(() => {
    let active = true;

    (async () => {
      const [token, cache] = await Promise.all([readToken(), readCache<CachedSession>()]);
      if (!active) return;

      if (!token) {
        setStatus('signedOut');
        return;
      }

      tokenRef.current = token;
      setAuthToken(token);
      if (cache?.user) {
        setUser(cache.user);
        setProfile(cache.profile || null);
      }
      setStatus('signedIn');

      // Refresh in the background; keep the cached session if the network is down.
      try {
        await refresh();
      } catch (caught) {
        if (caught instanceof ApiError && caught.status === 401) {
          await signOutLocally();
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [refresh, signOutLocally]);

  const login = useCallback(
    async (email: string, password: string) => {
      const response = await api.public<{ token: string; user: AuthUser }>('/auth/login', {
        method: 'POST',
        body: { email: email.trim().toLowerCase(), password },
      });

      if (response.data.user.role !== 'creator') {
        throw new ApiError(
          'This account is for businesses. Please use the CreatorBook business app.',
          403,
        );
      }

      tokenRef.current = response.data.token;
      setAuthToken(response.data.token);
      setUser(response.data.user);
      await writeToken(response.data.token);

      try {
        const creator = await api.get<{ profile: CreatorProfile; user: AuthUser }>('/creator/profile');
        setProfile(creator.data.profile);
        setUser(creator.data.user);
        await writeCache({ user: creator.data.user, profile: creator.data.profile } satisfies CachedSession);
      } catch {
        await writeCache({ user: response.data.user, profile: null } satisfies CachedSession);
      }

      setStatus('signedIn');
    },
    [],
  );

  const signup = useCallback(async (payload: SignupPayload) => {
    const response = await api.public<AuthSession>('/creator/signup', {
      method: 'POST',
      body: payload,
    });

    tokenRef.current = response.data.token;
    setAuthToken(response.data.token);
    setUser(response.data.user);
    setProfile(response.data.profile || null);
    await Promise.all([
      writeToken(response.data.token),
      writeCache({
        user: response.data.user,
        profile: response.data.profile || null,
      } satisfies CachedSession),
    ]);
    setStatus('signedIn');
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Stateless JWT logout: local state is the source of truth.
    }
    await signOutLocally();
  }, [signOutLocally]);

  const updateProfile = useCallback(
    (nextProfile?: CreatorProfile, nextUser?: AuthUser) => {
      const resolvedProfile = nextProfile || profile;
      const resolvedUser = nextUser || user;
      if (nextProfile) setProfile(nextProfile);
      if (nextUser) setUser(nextUser);
      if (resolvedUser) {
        void writeCache({ user: resolvedUser, profile: resolvedProfile } satisfies CachedSession);
      }
    },
    [profile, user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, profile, login, signup, logout, refresh, updateProfile }),
    [status, user, profile, login, signup, logout, refresh, updateProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
