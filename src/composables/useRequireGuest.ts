import type { RouteLocationRaw } from 'vue-router'

import { useAuthStore } from '@/stores/auth.store'
import type { RouteMiddlewareResult } from './useRequireAuth'

export function useRequireGuest() {
  const authStore = useAuthStore()

  async function requireGuest(redirectPath: RouteLocationRaw = '/'): Promise<RouteMiddlewareResult> {
    if (!authStore.currentUserLoaded) {
      await authStore.loadCurrentUser()
    }

    if (!authStore.isAuthenticated) {
      return true
    }

    return redirectPath
  }

  return { requireGuest }
}
