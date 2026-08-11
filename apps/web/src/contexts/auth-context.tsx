import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from "react";

import { api } from "../lib/api.js";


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
}


const AuthContext =
  createContext<AuthContextType | null>(null);


export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("user");
    return saved ? JSON.parse(saved) : null;
  });

  const [token, setToken] = useState<string | null>(
    () => localStorage.getItem("token"),
  );

  const [isLoading, setIsLoading] = useState(false);
  const [isLoading2fa, setIsLoading2fa] = useState(false);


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

      const { user: userData, token: tokenData, refreshToken } =
        data.data;

      localStorage.setItem("token", tokenData);
      localStorage.setItem("refreshToken", refreshToken);
      localStorage.setItem("user", JSON.stringify(userData));

        setToken(tokenData);
        setUser(userData);
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const verify2fa = useCallback(
    async (tempToken: string, token: string) => {
      setIsLoading2fa(true);
      try {
        const { data } = await api.post("/auth/2fa/verify", { tempToken, token });
        const { user: userData, token: tokenData, refreshToken } = data.data;
        localStorage.setItem("token", tokenData);
        localStorage.setItem("refreshToken", refreshToken);
        localStorage.setItem("user", JSON.stringify(userData));
        setToken(tokenData);
        setUser(userData);
      } finally {
        setIsLoading2fa(false);
      }
    },
    [],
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

      const { user: userData, token: tokenData, refreshToken } =
        response.data;

      localStorage.setItem("token", tokenData);
      localStorage.setItem("refreshToken", refreshToken);
      localStorage.setItem("user", JSON.stringify(userData));

        setToken(tokenData);
        setUser(userData);
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );


  const logout = useCallback(() => {
    void api.post("/auth/logout").catch(() => {
      // best-effort revocation; local state is cleared regardless
    });

    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");

    setToken(null);
    setUser(null);
  }, []);


  return (
    <AuthContext.Provider
      value={{ user, token, login, verify2fa, register, logout, isLoading, isLoading2fa }}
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
