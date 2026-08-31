import { computed, type Ref } from 'vue'

import { accessLevels, hasRequiredAccessLevel, type AccessLevel } from '@/constants/accessLevels'
import { allDepartments } from '@/constants/departments'
import { modules } from '@/constants/modules'
import { useAuthStore } from '@/stores/auth.store'
import type { DepartmentResponse } from '@/types/departments/types/departments.response.types'

type UseShortagesAccessOptions = {
  departments: Ref<DepartmentResponse[]>
  departmentSlug: Ref<string>
}

export function useShortagesAccess({ departments, departmentSlug }: UseShortagesAccessOptions) {
  const authStore = useAuthStore()

  const accessibleDepartments = computed(() =>
    departments.value.filter((department) => canAccessDepartment(department.slug, accessLevels.read)),
  )
  const currentDepartment = computed(
    () =>
      accessibleDepartments.value.find((department) => department.slug === departmentSlug.value) ??
      null,
  )
  const requestedDepartmentExists = computed(() =>
    departments.value.some((department) => department.slug === departmentSlug.value),
  )
  const canUseDepartment = computed(() => Boolean(currentDepartment.value))
  const canEditShortages = computed(() =>
    hasScopedModuleAccess(modules.shortages, currentDepartment.value?.slug, accessLevels.write),
  )

  function canAccessDepartment(
    departmentSlugValue: string | null | undefined,
    level: AccessLevel,
  ): boolean {
    if (!departmentSlugValue || !authStore.user) return false
    if (authStore.user.department === allDepartments) return true

    return authStore.user.access.departments.some(
      (access) =>
        access.departmentSlug === departmentSlugValue &&
        hasRequiredAccessLevel(access.accessLevel, level),
    )
  }

  function hasScopedModuleAccess(
    moduleSlug: string,
    departmentSlugValue: string | null | undefined,
    level: AccessLevel,
  ): boolean {
    if (!authStore.user) return false
    if (authStore.user.department === allDepartments) return true

    return authStore.user.access.modules.some(
      (access) =>
        access.moduleSlug === moduleSlug &&
        hasRequiredAccessLevel(access.accessLevel, level) &&
        (!access.departmentSlug || access.departmentSlug === departmentSlugValue),
    )
  }

  return {
    accessibleDepartments,
    canEditShortages,
    canUseDepartment,
    currentDepartment,
    requestedDepartmentExists,
  }
}
