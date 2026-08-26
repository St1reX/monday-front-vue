import type { RouteLocationRaw } from 'vue-router'

import { appConfig } from '@/config/app.config'
import type { AccessLevel } from '@/constants/accessLevels'
import type { DepartmentSlug } from '@/constants/departments'
import type { ModuleSlug } from '@/constants/modules'
import { useAuthStore } from '@/stores/auth.store'
import type { RouteMiddlewareResult } from './useRequireAuth'

export type AccessRequirementMode = 'all' | 'any'

export type AccessRequirement = {
  modules?: Partial<Record<ModuleSlug, AccessLevel>>
  departments?: Partial<Record<DepartmentSlug, AccessLevel>>
  mode?: AccessRequirementMode
  fallback?: RouteLocationRaw
}

const defaultForbiddenRoute: RouteLocationRaw = '/forbidden'

export function useRequireAccess() {
  const authStore = useAuthStore()

  async function requireAccess(
    requirement: AccessRequirement,
    redirectPath?: string,
  ): Promise<RouteMiddlewareResult> {
    if (!authStore.currentUserLoaded) {
      await authStore.loadCurrentUser()
    }

    if (!authStore.isAuthenticated) {
      return {
        path: appConfig.loginRoute,
        query: redirectPath ? { redirect: redirectPath } : undefined,
      }
    }

    if (hasRequiredAccess(requirement)) {
      return true
    }

    return falseAsForbidden(requirement)
  }

  function canAccess(requirement: AccessRequirement): boolean {
    if (!authStore.isAuthenticated) {
      return false
    }

    return hasRequiredAccess(requirement)
  }

  function hasRequiredAccess(requirement: AccessRequirement): boolean {
    const checks = [
      ...Object.entries(requirement.modules ?? {}).map(([moduleSlug, accessLevel]) =>
        authStore.hasModuleAccess(moduleSlug as ModuleSlug, accessLevel as AccessLevel),
      ),
      ...Object.entries(requirement.departments ?? {}).map(([departmentSlug, accessLevel]) =>
        authStore.hasDepartmentAccess(departmentSlug as DepartmentSlug, accessLevel as AccessLevel),
      ),
    ]

    if (checks.length === 0) {
      return true
    }

    return requirement.mode === 'any' ? checks.some(Boolean) : checks.every(Boolean)
  }

  function falseAsForbidden(requirement: AccessRequirement): RouteLocationRaw {
    return requirement.fallback ?? defaultForbiddenRoute
  }

  return { requireAccess, canAccess }
}
