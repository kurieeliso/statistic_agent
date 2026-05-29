import { create } from "zustand";
import type { SocketStatus } from "@/types/stats";

interface ConnectionState {
  status: SocketStatus;
  lastMessageAt: number | null;
  setStatus: (status: SocketStatus) => void;
  setLastMessageAt: (ts: number) => void;
}

export const useConnection = create<ConnectionState>((set) => ({
  status: "connecting",
  lastMessageAt: null,
  setStatus: (status) => set({ status }),
  setLastMessageAt: (lastMessageAt) => set({ lastMessageAt }),
}));
