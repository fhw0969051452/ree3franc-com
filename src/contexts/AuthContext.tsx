import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Session } from "@supabase/supabase-js";

type User = {
  user_id: string;
  email: string;
  name: string;
  role?: string;
  picture?: string;
  accountPaused?: boolean;
};

type AuthContextType = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  favorites: number[];
  toggleFavorite: (id: number) => Promise<void>;
  ratings: Record<number, number>;
  rateAnime: (id: number, rating: number) => Promise<void>;
  login: (userData: User) => void;
  logout: () => Promise<void>;
  updateAvatar: (url: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  favorites: [],
  toggleFavorite: async () => {},
  ratings: {},
  rateAnime: async () => {},
  login: () => {},
  logout: async () => {},
  updateAvatar: async () => {},
  refreshProfile: async () => {},
});

const FAV_KEY = "ree3franc.favorites";
const RAT_KEY = "ree3franc.ratings";

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState<number[]>(() => readLocal<number[]>(FAV_KEY, []));
  const [ratings, setRatings] = useState<Record<number, number>>(() => readLocal<Record<number, number>>(RAT_KEY, {}));

  const hydrate = useCallback(async (nextSession: Session | null) => {
    if (!nextSession?.user) {
      setUser(null);
      return;
    }
    const authUser = nextSession.user;
    const fallbackName =
      (authUser.user_metadata?.full_name as string | undefined) ||
      (authUser.email ? authUser.email.split("@")[0] : "Membre");

    setUser({
      user_id: authUser.id,
      email: authUser.email ?? "",
      name: fallbackName,
    });

    const [{ data: profile }, { data: roles }] = await Promise.all([
      supabase.from("profiles").select("display_name, avatar_url, bio, account_paused").eq("id", authUser.id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", authUser.id),
    ]);

    setUser({
      user_id: authUser.id,
      email: authUser.email ?? "",
      name: profile?.display_name || fallbackName,
      picture: profile?.avatar_url ?? undefined,
      accountPaused: profile?.account_paused === true,
      role: roles?.some((r) => r.role === "admin") ? "admin" : roles?.[0]?.role ?? "user",
    });
  }, []);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setTimeout(() => {
        void hydrate(nextSession);
      }, 0);
    });

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      void hydrate(data.session).finally(() => setLoading(false));
    });

    return () => sub.subscription.unsubscribe();
  }, [hydrate]);

  const refreshProfile = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    await hydrate(data.session);
  }, [hydrate]);

  const login = (userData: User) => setUser(userData);

  const updateAvatar = async (url: string) => {
    if (!user) return;
    await supabase.from("profiles").update({ avatar_url: url }).eq("id", user.user_id);
    setUser({ ...user, picture: url });
  };

  const rateAnime = async (animeId: number, rating: number) => {
    setRatings((prev) => {
      const next = { ...prev, [animeId]: rating };
      writeLocal(RAT_KEY, next);
      return next;
    });
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
  };

  const toggleFavorite = async (animeId: number) => {
    setFavorites((prev) => {
      const next = prev.includes(animeId) ? prev.filter((id) => id !== animeId) : [...prev, animeId];
      writeLocal(FAV_KEY, next);
      return next;
    });
  };

  return (
    <AuthContext.Provider
      value={{ user, session, loading, favorites, toggleFavorite, ratings, rateAnime, login, logout, updateAvatar, refreshProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
