import AsyncStorage from "@react-native-async-storage/async-storage";
import { setAuthTokenGetter, setBaseUrl, useLogout } from "@workspace/api-client-react";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

const TOKEN_KEY = "hms_auth_token";
const USER_KEY = "hms_user";

export interface User {
  id: number;
  name: string;
  email: string;
  role: "patient" | "staff" | "admin";
  phone?: string | null;
  createdAt: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (token: string, user: User) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

if (process.env.EXPO_PUBLIC_DOMAIN) {
  setBaseUrl(`https://${process.env.EXPO_PUBLIC_DOMAIN}`);
}

setAuthTokenGetter(async () => {
  return await AsyncStorage.getItem(TOKEN_KEY);
});

function AuthProviderInner({
  children,
  onLogout,
  registerLogoutFn,
}: {
  children: React.ReactNode;
  onLogout: () => Promise<void>;
  registerLogoutFn: (fn: () => void) => void;
}) {
  const logoutMutation = useLogout();

  useEffect(() => {
    registerLogoutFn(() => {
      logoutMutation.mutate(undefined, {
        onSettled: () => {
          onLogout();
        },
      });
    });
  }, []);

  return <>{children}</>;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [logoutFn, setLogoutFn] = useState<(() => void) | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [storedToken, storedUser] = await Promise.all([
          AsyncStorage.getItem(TOKEN_KEY),
          AsyncStorage.getItem(USER_KEY),
        ]);
        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
        }
      } catch {
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const clearSession = useCallback(async () => {
    await Promise.all([
      AsyncStorage.removeItem(TOKEN_KEY),
      AsyncStorage.removeItem(USER_KEY),
    ]);
    setToken(null);
    setUser(null);
  }, []);

  const login = useCallback(async (newToken: string, newUser: User) => {
    await Promise.all([
      AsyncStorage.setItem(TOKEN_KEY, newToken),
      AsyncStorage.setItem(USER_KEY, JSON.stringify(newUser)),
    ]);
    setToken(newToken);
    setUser(newUser);
  }, []);

  const logout = useCallback(async () => {
    if (logoutFn) {
      logoutFn();
    } else {
      await clearSession();
    }
  }, [logoutFn, clearSession]);

  const registerLogoutFn = useCallback((fn: () => void) => {
    setLogoutFn(() => fn);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!token && !!user,
        login,
        logout,
      }}
    >
      <AuthProviderInner onLogout={clearSession} registerLogoutFn={registerLogoutFn}>
        {children}
      </AuthProviderInner>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
