import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, storage } from "../api/axios.js";

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true while we check an existing login

  const clearSession = useCallback(() => {
    storage.remove("accessToken");
    storage.remove("refreshToken");
    setUser(null);
  }, []);

  // on first load: if tokens exist, ask the server who this is
  useEffect(() => {
    let active = true;
    if (!storage.get("accessToken") && !storage.get("refreshToken")) {
      setLoading(false);
      return undefined;
    }
    api
      .get("/auth/me")
      .then((res) => {
        if (active) setUser(res.data.user);
      })
      .catch(() => {
        if (active) clearSession();
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [clearSession]);

  // api layer tells us when the refresh token also failed
  useEffect(() => {
    const onForcedLogout = () => setUser(null);
    window.addEventListener("auth:logout", onForcedLogout);
    return () => window.removeEventListener("auth:logout", onForcedLogout);
  }, []);

  const saveSession = (data) => {
    storage.set("accessToken", data.accessToken);
    storage.set("refreshToken", data.refreshToken);
    setUser(data.user);
  };

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    saveSession(data);
  };

  const signup = async (name, email, password) => {
    const { data } = await api.post("/auth/signup", { name, email, password });
    saveSession(data);
  };

  const logout = () => clearSession();

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}