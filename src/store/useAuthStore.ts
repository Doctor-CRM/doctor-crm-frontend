import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { User } from "../types/auth";

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  setAuth: (token: string, user?: User) => void;
  syncSession: (user: User, token?: string) => void;
  updateUsername: (newUsername: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      setAuth: (token: string, user?: User) => {
        localStorage.setItem("auth_token", token);
        if (user?.username) {
          localStorage.setItem("logged_in_username", user.username);
        }
        if (user?.name) {
          localStorage.setItem("logged_in_name", user.name);
        }
        set({
          token,
          user: user || null,
          isAuthenticated: true,
        });
      },
      syncSession: (user: User, token?: string) => {
        const activeToken = token || get().token || localStorage.getItem("auth_token");
        if (token) {
          localStorage.setItem("auth_token", token);
        }
        if (user?.username) {
          localStorage.setItem("logged_in_username", user.username);
        }
        if (user?.name) {
          localStorage.setItem("logged_in_name", user.name);
        }
        set({
          token: activeToken || null,
          user,
          isAuthenticated: Boolean(activeToken),
        });
      },
      updateUsername: (newUsername: string) => {
        const trimmed = newUsername.trim();
        localStorage.setItem("logged_in_username", trimmed);
        set((state) => ({
          user: state.user
            ? { ...state.user, username: trimmed }
            : { username: trimmed },
        }));
      },
      logout: () => {
        localStorage.removeItem("auth_token");
        localStorage.removeItem("logged_in_username");
        localStorage.removeItem("logged_in_name");
        set({
          token: null,
          user: null,
          isAuthenticated: false,
        });
      },
    }),
    {
      name: "doctor_crm_auth",
      storage: createJSONStorage(() => localStorage),
    }
  )
);
