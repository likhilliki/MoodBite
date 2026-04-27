import { create } from 'zustand';

interface AppState {
  user: { uid: string; name: string } | null;
  setUser: (user: any | null) => void;
  // Offline sync queue mock
  offlineQueue: any[];
  addToQueue: (task: any) => void;
  clearQueue: () => void;
}

export const useStore = create<AppState>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
  offlineQueue: [],
  addToQueue: (task) => set((state) => ({ offlineQueue: [...state.offlineQueue, task] })),
  clearQueue: () => set({ offlineQueue: [] }),
}));
