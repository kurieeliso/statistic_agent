import { create } from "zustand";

/**
 * Monotonic version counter that bumps every time the user switches backend.
 * Hooks that own a long-lived resource (WebSockets, polling timers) include
 * `version` in their effect deps so they tear down and reopen against the new
 * endpoint without a page reload.
 */
interface EndpointStore {
  version: number;
  bump: () => void;
}

export const useEndpointStore = create<EndpointStore>((set) => ({
  version: 0,
  bump: () => set((s) => ({ version: s.version + 1 })),
}));
