import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { getMyProfile } from "./auth.functions";
import { roleFromProfile, type AuthProfile, type UserRole } from "./auth-shared";

interface AuthContextValue {
  session: Session | null;
  profile: AuthProfile | null;
  accessToken: string | null;
  role: UserRole;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<AuthProfile | null>;
  signOut: () => Promise<void>;
  /** Re-fetches the current profile so league changes show up immediately. */
  refreshProfile: () => Promise<AuthProfile | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function translateAuthError(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes("invalid login credentials")) return "Correo o contraseña incorrectos.";
  if (normalized.includes("email not confirmed"))
    return "Confirma tu correo antes de iniciar sesión.";
  if (normalized.includes("rate limit"))
    return "Demasiados intentos. Espera un momento y vuelve a probar.";
  if (normalized.includes("network"))
    return "No se pudo conectar con el servidor. Revisa tu conexión.";
  return message;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const load = async (nextSession: Session | null) => {
      if (!active) return;
      setSession(nextSession);
      if (!nextSession) {
        setProfile(null);
        setLoading(false);
        return;
      }
      try {
        const nextProfile = await getMyProfile({ data: { accessToken: nextSession.access_token } });
        if (active) setProfile(nextProfile);
      } catch {
        if (active) setProfile(null);
      } finally {
        if (active) setLoading(false);
      }
    };

    void supabase.auth.getSession().then(({ data }) => load(data.session));
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void load(nextSession);
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(translateAuthError(error.message));

    let nextProfile: AuthProfile | null = null;
    if (data.session) {
      try {
        nextProfile = await getMyProfile({ data: { accessToken: data.session.access_token } });
      } catch {
        nextProfile = null;
      }
    }
    setSession(data.session);
    setProfile(nextProfile);
    setLoading(false);
    return nextProfile;
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setSession(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const accessToken = session?.access_token;
    if (!accessToken) {
      setProfile(null);
      return null;
    }
    try {
      const nextProfile = await getMyProfile({ data: { accessToken } });
      setProfile(nextProfile);
      return nextProfile;
    } catch {
      return null;
    }
  }, [session]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      profile,
      accessToken: session?.access_token ?? null,
      role: roleFromProfile(profile),
      loading,
      signIn,
      signOut,
      refreshProfile,
    }),
    [session, profile, loading, signIn, signOut, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe usarse dentro de AuthProvider.");
  return context;
}
