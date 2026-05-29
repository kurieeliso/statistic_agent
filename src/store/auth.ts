import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

// TODO(backend): replace this with a real POST /api/login call once the
// backend exposes auth. The rest of the app already reads `token` from
// this store and sends it in the Authorization header.
const HARDCODED_USERNAME = "admin";
const HARDCODED_PASSWORD = "udevs2026";

export interface AuthUser {
  username: string;
  name: string;
  role: "admin" | "viewer";
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  hydrated: boolean;
  login: (
    username: string,
    password: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  logout: () => void;
}

async function fakeLogin(
  username: string,
  password: string,
): Promise<{ token: string; user: AuthUser } | { error: string }> {
  // Simulate network latency so the UI loading state is real
  await new Promise((r) => setTimeout(r, 350));
  if (
    username.trim().toLowerCase() === HARDCODED_USERNAME &&
    password === HARDCODED_PASSWORD
  ) {
    return {
      token: `local.${btoa(`${username}:${Date.now()}`)}`,
      user: { username, name: "Admin", role: "admin" },
    };
  }
  return { error: "Invalid username or password" };
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      hydrated: false,
      login: async (username, password) => {
        const res = await fakeLogin(username, password);
        if ("error" in res) return { ok: false, error: res.error };
        set({ token: res.token, user: res.user });
        return { ok: true };
      },
      logout: () => set({ token: null, user: null }),
    }),
    {
      name: "ma-auth",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ token: s.token, user: s.user }),
      onRehydrateStorage: () => (state) => {
        if (state) state.hydrated = true;
      },
    },
  ),
);

export function getAuthToken(): string | null {
  return useAuth.getState().token;
}
