import { create } from "zustand";

/**
 * Frontend-only override for the displayed balance. The backend can't always
 * pull live credit (no admin/billing key for the provider, etc.) — in those
 * cases the user can set a manual value here and the UI will use it as the
 * source of truth instead of the (likely null) backend number.
 *
 * Persisted to localStorage so it survives reloads.
 */

const STORAGE_KEY = "manual-balance";

function readInitial(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

interface ManualBalanceState {
  value: number | null;
  setValue: (value: number | null) => void;
}

export const useManualBalance = create<ManualBalanceState>((set) => ({
  value: readInitial(),
  setValue: (value) => {
    if (typeof window !== "undefined") {
      try {
        if (value == null) {
          window.localStorage.removeItem(STORAGE_KEY);
        } else {
          window.localStorage.setItem(STORAGE_KEY, String(value));
        }
      } catch {
        // ignore quota / privacy errors
      }
    }
    set({ value });
  },
}));
