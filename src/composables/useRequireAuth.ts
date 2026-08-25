import type { RouteLocationRaw } from 'vue-router'

import { appConfig } from '@/config/app.config'
import { useAuthStore } from '@/stores/auth.store'

export type RouteMiddlewareResult = true | RouteLocationRaw

export function useRequireAuth() {
  const authStore = useAuthStore()

  async function requireAuth(redirectPath?: string): Promise<RouteMiddlewareResult> {
    if (!authStore.currentUserLoaded) {
      await authStore.loadCurrentUser()
    }

    if (authStore.isAuthenticated) {
      return true
    }

    return {
      path: appConfig.loginRoute,
      query: redirectPath ? { redirect: redirectPath } : undefined,
    }
  }

  return { requireAuth }
}
