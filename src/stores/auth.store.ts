import { defineStore } from 'pinia'

import { authApiClient } from '@/api/auth/AuthApiClient'
import type { AppUser } from '@/types/globals/appUser.types'

interface AuthState {
  user: AppUser | null
  isLoadingCurrentUser: boolean
  currentUserLoaded: boolean
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    user: null,
    isLoadingCurrentUser: false,
    currentUserLoaded: false,
  }),

  getters: {
    isAuthenticated: (state) => state.user !== null,
  },

  actions: {
    async loadCurrentUser(): Promise<AppUser | null> {
      this.isLoadingCurrentUser = true

      try {
        const user = await authApiClient.me()

        this.user = user
        return user
      } finally {
        this.isLoadingCurrentUser = false
        this.currentUserLoaded = true
      }
    },

    setUser(user: AppUser): void {
      this.user = user
      this.currentUserLoaded = true
    },

    async logout(): Promise<void> {
      await authApiClient.logout()
      this.clearUser()
    },

    clearUser(): void {
      this.user = null
      this.currentUserLoaded = true
    },
  },
})
