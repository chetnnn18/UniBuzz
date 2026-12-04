import { useCallback, useEffect, useMemo, useState } from "react";
import { api, clearAuthToken, setAuthToken, setUnauthorizedHandler } from "../lib/api";
import { AuthContext } from "./context";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(({ skipLogoutRequest = false } = {}) => {
    setUser(null);
    clearAuthToken();
    if (!skipLogoutRequest) {
      api("/auth/logout", { method: "POST" }).catch(() => {});
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    api("/auth/me")
      .then((result) => setUser(result.user))
      .catch(() => {
        clearAuthToken();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [logout]);

  const authenticate = useCallback(async (endpoint, values) => {
    const result = await api(endpoint, { method: "POST", body: values });
    if (result.token) setAuthToken(result.token);
    setUser(result.user);
    return result.user;
  }, []);

  const refreshUser = useCallback(async () => {
    const result = await api("/auth/me");
    setUser(result.user);
    return result.user;
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    login: (values) => authenticate("/auth/login", values),
    register: (values) => authenticate("/auth/register", values),
    logout,
    refreshUser,
  }), [user, loading, authenticate, logout, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
