import { create } from "zustand";

interface UserState {
  role: "guest" | "student";
  setRole: (role: "guest" | "student") => void;
}

export const useUserStore = create<UserState>((set) => ({
  role: "guest",
  setRole: (role) => set({ role }),
}));