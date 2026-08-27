import type { Router } from 'vue-router'

import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { useRequireAuth } from '@/composables/auth/useRequireAuth'
import { useRequireGuest } from '@/composables/auth/useRequireGuest'

export function registerRouterGuards(router: Router) {
  router.beforeEach(async (to) => {
    if (to.meta.requiresGuest) {
      const { requireGuest } = useRequireGuest()

      return requireGuest()
    }

    if (to.meta.requiresAuth) {
      const { requireAuth } = useRequireAuth()

      const authResult = await requireAuth(to.fullPath)

      if (authResult !== true) {
        return authResult
      }
    }

    if (to.meta.access) {
      const { requireAccess } = useRequireAccess()

      return requireAccess(to.meta.access, to.fullPath)
    }

    return true
  })
}
