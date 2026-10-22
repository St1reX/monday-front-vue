import { defineStore } from 'pinia'

import { authApiClient } from '@/api/auth/AuthApiClient'
import { ApiError } from '@/api/errors'
import { departments } from '@/constants/departments'
import { accessLevels, hasRequiredAccessLevel, type AccessLevel } from '@/constants/accessLevels'
import { modules, type ModuleSlug } from '@/constants/modules'
import { socketClient } from '@/sockets/SocketClient'
import type { AppUser } from '@/types/globals/types/appUser.types'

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
    canManageAllDepartments: (state) => {
      if (!state.user) {
        return false
      }

      const canManageAdmin = state.user.access.modules.some(
        (access) => access.moduleSlug === modules.administration && hasRequiredAccessLevel(access.accessLevel, accessLevels.manage),
      )
      const hasAllDepartments = Object.values(departments).every((departmentSlug) =>
        state.user?.access.departments.some((access) => access.departmentSlug === departmentSlug),
      )
      return canManageAdmin && hasAllDepartments
    },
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
      socketClient.connect()
    },

    async logout(): Promise<void> {
      try {
        await authApiClient.logout()
      } catch (error) {
        if (!(error instanceof ApiError && (error.status === 401 || error.status === undefined))) {
          console.error('Logout request failed.', error)
        }
      } finally {
        this.clearUser()
      }
    },

    clearUser(): void {
      this.user = null
      this.currentUserLoaded = true
      socketClient.disconnect()
    },

    hasDepartmentAccess(departmentSlug: string): boolean {
      if (!this.user) {
        return false
      }

      return this.user.access.departments.some((access) => access.departmentSlug === departmentSlug)
    },

    hasModuleAccess(moduleSlug: ModuleSlug, requiredLevel: AccessLevel): boolean {
      if (!this.user) {
        return false
      }

      return this.user.access.modules.some(
        (access) =>
          access.moduleSlug === moduleSlug &&
          hasRequiredAccessLevel(access.accessLevel, requiredLevel),
      )
    },
  },
})
