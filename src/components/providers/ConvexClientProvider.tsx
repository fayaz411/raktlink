"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { ConvexProvider, ConvexReactClient, useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { ToastProvider } from "@/components/ui/ToastProvider";

const convexUrl =
  process.env.NEXT_PUBLIC_CONVEX_URL || "http://127.0.0.1:3210";

const convex = new ConvexReactClient(convexUrl);

type Role = "donor" | "hospital" | "blood_bank" | "admin";

interface AuthContextValue {
  sessionToken: string | null;
  role: Role | null;
  isHydrated: boolean;
  sessionData: ReturnType<typeof useQuery<typeof api.auth.getCurrentSession>>;
  setClientSession: (token: string, role: Role) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function AuthStateProvider({ children }: { children: React.ReactNode }) {
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  const logoutMutation = useMutation(api.auth.logout);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data.authenticated && data.sessionToken) {
          setSessionToken(data.sessionToken);
          setRole(data.role);
        }
        setIsHydrated(true);
      })
      .catch(() => {
        if (active) setIsHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const sessionData = useQuery(
    api.auth.getCurrentSession,
    sessionToken ? { sessionToken } : "skip"
  );

  const setClientSession = useCallback(async (token: string, userRole: Role) => {
    await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionToken: token, role: userRole }),
    });
    setSessionToken(token);
    setRole(userRole);
  }, []);

  const signOut = useCallback(async () => {
    const tokenToRevoke = sessionToken;
    setSessionToken(null);
    setRole(null);
    await fetch("/api/auth/logout", { method: "POST" });
    if (tokenToRevoke) {
      try {
        await logoutMutation({ sessionToken: tokenToRevoke });
      } catch {
        // Ignore if session already expired
      }
    }
  }, [logoutMutation, sessionToken]);

  const value = useMemo(
    () => ({
      sessionToken,
      role,
      isHydrated,
      sessionData,
      setClientSession,
      signOut,
    }),
    [sessionToken, role, isHydrated, sessionData, setClientSession, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function ConvexClientProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ConvexProvider client={convex}>
      <ToastProvider>
        <AuthStateProvider>{children}</AuthStateProvider>
      </ToastProvider>
    </ConvexProvider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside ConvexClientProvider");
  }
  return ctx;
}
