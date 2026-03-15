import { create } from "zustand";
import { persist } from "zustand/middleware";

type UserRole = "guest" | "student" | "admin";

interface UserState {
  isLoggedIn: boolean;
  accessToken: string | null;
  refreshToken: string | null;
  userId: string | null;
  role: UserRole;

  login: (data: {
    accessToken: string;
    refreshToken?: string | null;
    userId: string;
    role: UserRole;
  }) => void;

  logout: () => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      isLoggedIn: false,
      accessToken: null,
      refreshToken: null,
      userId: null,
      role: "guest",

      login: ({ accessToken, refreshToken, userId, role }) =>
        set({
          isLoggedIn: true,
          accessToken,
          refreshToken: refreshToken ?? null,
          userId,
          role,
        }),

      logout: () =>
        set({
          isLoggedIn: false,
          accessToken: null,
          refreshToken: null,
          userId: null,
          role: "guest",
        }),
    }),
    {
      name: "user-storage",
    }
  )
);

