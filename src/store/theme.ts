import { create } from "zustand";

export type Theme = "light" | "dark";

const STORAGE_KEY = "theme";

function readInitial(): Theme {
  if (typeof window === "undefined") return "light";
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === "light" || stored === "dark") return stored;
  // Honour OS preference on first load
  if (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  ) {
    return "dark";
  }
  return "light";
}

function applyToDocument(theme: Theme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
}

interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggle: () => void;
}

export const useTheme = create<ThemeState>((set, get) => {
  const initial = readInitial();
  applyToDocument(initial);
  return {
    theme: initial,
    setTheme: (theme) => {
      window.localStorage.setItem(STORAGE_KEY, theme);
      applyToDocument(theme);
      set({ theme });
    },
    toggle: () => {
      const next = get().theme === "light" ? "dark" : "light";
      get().setTheme(next);
    },
  };
});
