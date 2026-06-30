import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Minimal client-side auth state. Per the project constraints we keep large
 * payloads OUT of Zustand — this only holds the lightweight session identity
 * plus the JWT pair; server data lives in the React Query cache.
 */
interface AuthUser {
  name: string;
  email: string;
  /** Small (downscaled) data-URL avatar. Kept tiny so the persisted blob stays light. */
  avatarUrl?: string | null;
  emailVerified?: boolean;
}

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  login: (user: AuthUser, tokens: AuthTokens) => void;
  /** Merge a partial update into the current user (e.g. profile edits, avatar). */
  updateUser: (patch: Partial<AuthUser>) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      login: (user, tokens) =>
        set({
          user,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          isAuthenticated: true,
        }),
      updateUser: (patch) =>
        set((state) =>
          state.user ? { user: { ...state.user, ...patch } } : {},
        ),
      logout: () =>
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
        }),
    }),
    { name: "linguistai-auth" },
  ),
);
