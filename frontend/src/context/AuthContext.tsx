"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { loginAccount, logoutAccount, refreshAccount } from "@/services/authService";
import type { ApiResult, AuthData, LoginInput, UserProfile } from "@/types/auth";
import { getApi, setApiAccessToken, setApiRefreshHandler } from "@/lib/apiClient";

type AuthState = {
  user: UserProfile | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login(input: LoginInput): Promise<ApiResult<AuthData>>;
  logout(): Promise<ApiResult<null>>;
  refreshSession(): Promise<ApiResult<AuthData>>;
  refreshUser(): Promise<ApiResult<UserProfile>>;
};

const AuthContext = createContext<AuthState | null>(null);
let refreshInFlight: Promise<ApiResult<AuthData>> | null = null;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const sessionVersion = useRef(0);

  const accept = useCallback((data: AuthData) => { setApiAccessToken(data.accessToken); setUser(data.user); setAccessToken(data.accessToken); }, []);
  const clear = useCallback(() => { setApiAccessToken(null); setUser(null); setAccessToken(null); }, []);

  const refreshSession = useCallback(async () => {
    const version = sessionVersion.current;
    refreshInFlight ??= refreshAccount().finally(() => { refreshInFlight = null; });
    const result = await refreshInFlight;
    if (version === sessionVersion.current) {
      if (result.success) {
        accept(result.data);
        const profile = await getApi<UserProfile>("/users/me", true);
        if (version === sessionVersion.current && profile.success) setUser(profile.data);
      }
      else clear();
      setIsLoading(false);
    }
    return result;
  }, [accept, clear]);

  useEffect(() => { void Promise.resolve().then(refreshSession); }, [refreshSession]);
  useEffect(() => {
    setApiRefreshHandler(refreshSession);
    return () => setApiRefreshHandler(null);
  }, [refreshSession]);

  const login = useCallback(async (input: LoginInput) => {
    const result = await loginAccount(input);
    if (result.success) {
      sessionVersion.current += 1; accept(result.data); setIsLoading(false);
      const version = sessionVersion.current;
      void getApi<UserProfile>("/users/me").then((profile) => { if (version === sessionVersion.current && profile.success) setUser(profile.data); });
    }
    return result;
  }, [accept]);

  const logout = useCallback(async () => {
    if (refreshInFlight) await refreshInFlight;
    const result = await logoutAccount();
    if (result.success) { sessionVersion.current += 1; clear(); setIsLoading(false); }
    return result;
  }, [clear]);

  const refreshUser = useCallback(async (): Promise<ApiResult<UserProfile>> => {
    const result = await getApi<UserProfile>("/users/me");
    if (result.success) setUser(result.data);
    return result;
  }, []);

  const value = useMemo<AuthState>(() => ({ user, accessToken, isAuthenticated: !!user && !!accessToken,
    isLoading, login, logout, refreshSession, refreshUser }), [user, accessToken, isLoading, login, logout, refreshSession, refreshUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth phải được gọi trong AuthProvider.");
  return context;
}
