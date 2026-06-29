import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Minimal client-side auth state. Per the project constraints we keep large
 * payloads OUT of Zustand — this only holds the lightweight session identity;
 * server data lives in the React Query cache.
 */
interface AuthUser {
  name: string;
  email: string;
}

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (user: AuthUser) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      login: (user) => set({ user, isAuthenticated: true }),
      logout: () => set({ user: null, isAuthenticated: false }),
    }),
    { name: "linguistai-auth" },
  ),
);
