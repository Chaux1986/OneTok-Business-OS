import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";

import {
  api,
  setAccessToken,
  refreshAccessToken,
  broadcastLogout,
} from "../lib/api.js";


interface User {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  companyId: string;
  branchId: string | null;
}


interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void | { requiresTwoFactor: true; tempToken: string; userId: string }>;
  verify2fa: (tempToken: string, token: string) => Promise<void>;
  register: (data: {
    email: string;
    password: string;
    firstName: string;
    lastName?: string;
    companyName: string;
  }) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
  isLoading2fa: boolean;
  isBootstrapping: boolean;
}


const AuthContext =
  createContext<AuthContextType | null>(null);


export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);

  const [token, setToken] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isLoading2fa, setIsLoading2fa] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(true);


  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        localStorage.removeItem("token");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("user");

        const newToken = await refreshAccessToken();
        if (cancelled) return;

        setToken(newToken);

        const { data } = await api.get("/auth/me");
        if (!cancelled) setUser(data.data.user);
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setIsBootstrapping(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);


  const applyAuth = useCallback((userData: User, tokenData: string) => {
    setAccessToken(tokenData);
    setToken(tokenData);
    setUser(userData);
  }, []);


  const login = useCallback(
    async (email: string, password: string) => {
      setIsLoading(true);

      try {
      const { data } = await api.post("/auth/login", {
        email,
        password,
      });

      if (data.data?.requiresTwoFactor) {
        return data.data as { requiresTwoFactor: true; tempToken: string; userId: string };
      }

      const { user: userData, token: tokenData } =
        data.data;

      applyAuth(userData, tokenData);
      } finally {
        setIsLoading(false);
      }
    },
    [applyAuth],
  );

  const verify2fa = useCallback(
    async (tempToken: string, token: string) => {
      setIsLoading2fa(true);
      try {
        const { data } = await api.post("/auth/2fa/verify", { tempToken, token });
        const { user: userData, token: tokenData } = data.data;
        applyAuth(userData, tokenData);
      } finally {
        setIsLoading2fa(false);
      }
    },
    [applyAuth],
  );


  const register = useCallback(
    async (data: {
      email: string;
      password: string;
      firstName: string;
      lastName?: string;
      companyName: string;
    }) => {
      setIsLoading(true);

      try {
      const { data: response } = await api.post(
        "/auth/register",
        data,
      );

      const { user: userData, token: tokenData } =
        response.data;

      applyAuth(userData, tokenData);
      } finally {
        setIsLoading(false);
      }
    },
    [applyAuth],
  );


  const logout = useCallback(() => {
    void api.post("/auth/logout").catch(() => {
      // best-effort revocation; local state is cleared regardless
    });

    broadcastLogout();

    setAccessToken(null);
    setToken(null);
    setUser(null);
  }, []);


  return (
    <AuthContext.Provider
      value={{ user, token, login, verify2fa, register, logout, isLoading, isLoading2fa, isBootstrapping }}
    >
      {children}
    </AuthContext.Provider>
  );
}


export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
