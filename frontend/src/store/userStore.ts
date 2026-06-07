import { create } from 'zustand';

interface User {
  id: number;
  vkId: string;
  firstName: string;
  lastName: string | null;
  role: 'participant' | 'admin';
  track: string | null;
  points: number;
  reflectionLevel: number;
  reflectionPoints: number;
}

interface AppState {
  user: User | null;
  isRegistered: boolean;
  isLoading: boolean;
  currentPanel: string;
  setUser: (user: User) => void;
  setIsRegistered: (val: boolean) => void;
  setLoading: (val: boolean) => void;
  setPanel: (panel: string) => void;
}

export const useStore = create<AppState>((set) => ({
  user: null,
  isRegistered: false,
  isLoading: true,
  currentPanel: 'home',
  setUser: (user) => set({ user, isRegistered: !!user.track }),
  setIsRegistered: (val) => set({ isRegistered: val }),
  setLoading: (val) => set({ isLoading: val }),
  setPanel: (panel) => set({ currentPanel: panel }),
}));
